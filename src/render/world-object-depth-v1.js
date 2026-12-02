// A placement offset changes draw order, never position or physical elevation.
export function worldObjectDrawDepthV1(object){
  const {y,z}=object.transform;
  return y+(Number.isFinite(z)?z:0);
}
