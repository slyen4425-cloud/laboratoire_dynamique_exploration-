"""Offline preparation of opaque repeating RGB tiles, using only Python stdlib.
The input artwork is never overwritten. RGB PNG, 8-bit/non-interlaced only.
"""
import struct
import zlib

SIG = b'\x89PNG\r\n\x1a\n'

def decode_rgb_png(data):
    if data[:8] != SIG:
        raise ValueError('PNG source required')
    w, h, depth, color, comp, filt, interlace = struct.unpack('>IIBBBBB', data[16:29])
    if (depth, color, comp, filt, interlace) != (8, 2, 0, 0, 0) or not (16 <= w <= 4096 and 16 <= h <= 4096):
        raise ValueError('Expected 8-bit RGB non-interlaced PNG')
    chunks, pos = [], 8
    while pos < len(data):
        n = int.from_bytes(data[pos:pos+4], 'big')
        kind = data[pos+4:pos+8]
        part = data[pos+8:pos+8+n]
        if len(part) != n or zlib.crc32(kind+part) != int.from_bytes(data[pos+8+n:pos+12+n], 'big'):
            raise ValueError('Invalid PNG CRC')
        if kind == b'IDAT': chunks.append(part)
        pos += n+12
        if kind == b'IEND': break
    raw = zlib.decompress(b''.join(chunks)); stride = w*3
    if len(raw) != (stride+1)*h: raise ValueError('Unexpected PNG raster length')
    prev = bytearray(stride); rows=[]
    for y in range(h):
        mode = raw[y*(stride+1)]; row = bytearray(raw[y*(stride+1)+1:(y+1)*(stride+1)])
        if mode > 4: raise ValueError('Unknown PNG filter')
        for i in range(stride):
            a = row[i-3] if i>=3 else 0; b = prev[i]; c = prev[i-3] if i>=3 else 0
            if mode == 1: v=a
            elif mode == 2: v=b
            elif mode == 3: v=(a+b)//2
            elif mode == 4:
                p=a+b-c; pa=abs(p-a); pb=abs(p-b); pc=abs(p-c)
                v=a if pa<=pb and pa<=pc else b if pb<=pc else c
            else: v=0
            row[i]=(row[i]+v)&255
        rows.append(row); prev=row
    return w,h,rows

def box_blur(plane, n, r):
    def horizontal(a):
        out=[]
        for row in a:
            pad=[row[0]]*r+row+[row[-1]]*r
            prefix=[0.0]
            for v in pad: prefix.append(prefix[-1]+v)
            out.append([(prefix[x+2*r+1]-prefix[x])/(2*r+1) for x in range(n)])
        return out
    return [list(row) for row in zip(*horizontal([list(row) for row in zip(*horizontal(plane))]))]

def make_tile(data, size=128, radius=20, lighting_strength=.9, margin=8):
    if not (16<=size<=512 and 1<=radius<size//2 and 1<=margin<size//4 and 0<=lighting_strength<=1):
        raise ValueError('Invalid tile preparation parameters')
    w,h,rows=decode_rgb_png(data)
    channels=[]
    for c in range(3):
        # Box downsample the original art; no arbitrary crop or new detail.
        p=[]
        for y in range(size):
            lo=y*h//size; hi=max(lo+1,(y+1)*h//size)
            row=[]
            for x in range(size):
                l=x*w//size; r=max(l+1,(x+1)*w//size)
                row.append(sum(rows[yy][xx*3+c] for yy in range(lo,hi) for xx in range(l,r))/((hi-lo)*(r-l)))
            p.append(row)
        low=p
        for _ in range(3): low=box_blur(low,size,radius)
        mean=sum(map(sum,low))/(size*size)
        p=[[p[y][x]-lighting_strength*(low[y][x]-mean) for x in range(size)] for y in range(size)]
        # Only correct a narrow seam; avoid spreading fine edge details across the tile.
        for y in range(size):
            diff=(p[y][-1]-p[y][0])/2
            for k in range(margin):
                weight=(1-k/margin)**2
                p[y][k]+=diff*weight; p[y][-1-k]-=diff*weight
        for x in range(size):
            diff=(p[-1][x]-p[0][x])/2
            for k in range(margin):
                weight=(1-k/margin)**2
                p[k][x]+=diff*weight; p[-1-k][x]-=diff*weight
        channels.append([[min(255,max(0,round(v))) for v in row] for row in p])
    # Enforce exact periodic edge equality, without changing the interior.
    for p in channels:
        for row in p: row[-1]=row[0]
        p[-1]=p[0][:]
    raw=bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size): raw.extend([p[y][x] for p in channels]+[255])
    def chunk(kind, content):
        return struct.pack('>I',len(content))+kind+content+struct.pack('>I',zlib.crc32(kind+content))
    return SIG+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')
