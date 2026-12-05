import {
  prepareMapActorPixels
} from '../actors/map-actor-image-analysis.js';

export function createMapActorVisualPreparer({
  imageLoader,
  canvasFactory = () => document.createElement('canvas')
} = {}) {
  if (!imageLoader || typeof imageLoader.get !== 'function') {
    throw new Error('Map Actor Visual Preparer requires imageLoader');
  }

  const prepared = new Map();
  const states = new Map();
  const canvasModes = new Map();
  let disposed = false;

  function prepareOne(assetId,preserveCanvas=false) {
    if (disposed) {
      return Object.freeze({
        assetId,
        state: 'disposed'
      });
    }

    if (prepared.has(assetId)) {
      if(canvasModes.get(assetId)!==preserveCanvas)
        throw new RangeError('Prepared Map Actor canvas mode cannot change silently');
      return Object.freeze({
        assetId,
        state: 'ready'
      });
    }

    const image = imageLoader.get(assetId);
    if (!image) {
      states.set(assetId, 'error');
      return Object.freeze({
        assetId,
        state: 'error'
      });
    }

    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;

    if (!width || !height) {
      states.set(assetId, 'error');
      return Object.freeze({
        assetId,
        state: 'error'
      });
    }

    const sourceCanvas = canvasFactory();
    sourceCanvas.width = width;
    sourceCanvas.height = height;
    const sourceContext = sourceCanvas.getContext('2d', {
      willReadFrequently: true
    });

    sourceContext.clearRect(0, 0, width, height);
    sourceContext.drawImage(image, 0, 0, width, height);

    const sourceData = sourceContext.getImageData(
      0,
      0,
      width,
      height
    );
    const result = prepareMapActorPixels({
      data: sourceData.data,
      width,
      height
    });

    const processedData = sourceContext.createImageData(
      width,
      height
    );
    processedData.data.set(result.pixels);
    sourceContext.putImageData(processedData, 0, 0);

    // Sprite frames share the same authored canvas geometry and a constant
    // foot anchor. Cropping each silhouette independently makes movement
    // sequences jump as the legs/arms change pose. The original single-image
    // mode retains its proven auto-crop and anchor behaviour.
    const outputCanvas=preserveCanvas?sourceCanvas:canvasFactory();
    if(!preserveCanvas){
      outputCanvas.width=result.bounds.width;
      outputCanvas.height=result.bounds.height;
      const outputContext=outputCanvas.getContext('2d');
      outputContext.clearRect(0,0,outputCanvas.width,outputCanvas.height);
      outputContext.drawImage(sourceCanvas,result.bounds.x,result.bounds.y,
        result.bounds.width,result.bounds.height,0,0,
        result.bounds.width,result.bounds.height);
    }

    // Find the contact point in the bottom 5% of the actual silhouette, not the canvas padding.
    const bottom=result.bounds.y+result.bounds.height-1;
    const top=Math.max(result.bounds.y,bottom-Math.max(1,Math.ceil(result.bounds.height*.05)));
    let left=width,right=-1;
    for(let y=top;y<=bottom;y++)for(let x=result.bounds.x;x<result.bounds.x+result.bounds.width;x++){
      if(result.pixels[(y*width+x)*4+3]>8){left=Math.min(left,x);right=Math.max(right,x);}
    }
    const footX=right>=left?(left+right+1)/2:result.bounds.x+result.bounds.width/2;
    const foot=Object.freeze({x:preserveCanvas?footX/width:(footX-result.bounds.x)/result.bounds.width,
      y:preserveCanvas?(bottom+1)/height:1});
    prepared.set(
      assetId,
      Object.freeze({
        assetId,
        source: outputCanvas,
        width: outputCanvas.width,
        height: outputCanvas.height,
        aspectRatio:
          outputCanvas.width / Math.max(1, outputCanvas.height),
        anchor: preserveCanvas?Object.freeze({x:.5,y:.96}):result.anchor,
        foot,
        backgroundMode: result.backgroundMode
      })
    );
    states.set(assetId, 'ready');
    canvasModes.set(assetId,preserveCanvas);

    return Object.freeze({
      assetId,
      state: 'ready'
    });
  }

  function prepare(assetIds,{preserveCanvas=false}={}) {
    const ids = Array.isArray(assetIds)
      ? [...new Set(
          assetIds.filter(
            (assetId) =>
              typeof assetId === 'string' &&
              assetId.trim()
          )
        )]
      : [];

    const results = ids.map(id=>prepareOne(id,preserveCanvas===true));

    return Object.freeze({
      total: results.length,
      ready: results.filter(
        (result) => result.state === 'ready'
      ).length,
      errors: results.filter(
        (result) => result.state === 'error'
      ).length,
      disposed
    });
  }

  function get(assetId) {
    return prepared.get(assetId) ?? null;
  }

  function state(assetId) {
    return states.get(assetId) ?? 'unprepared';
  }

  function dispose() {
    disposed = true;
    prepared.clear();
    states.clear();
    canvasModes.clear();
  }

  return Object.freeze({
    prepare,
    get,
    state,
    dispose
  });
}
