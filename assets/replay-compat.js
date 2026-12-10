/* Match replay uses these standard methods in both its worker and the page. */
(function () {
  'use strict';
  function at(index) {
    const object = Object(this);
    const length = Math.min(Math.max(Math.trunc(Number(object.length)) || 0,0),Number.MAX_SAFE_INTEGER);
    const offset = Math.trunc(Number(index)) || 0;
    const position = offset < 0 ? length + offset : offset;
    return position >= 0 && position < length ? object[position] : undefined;
  }
  for (const prototype of [Array.prototype, Object.getPrototypeOf(Uint8Array.prototype)]) {
    if (!prototype.at) Object.defineProperty(prototype,'at',{value:at,writable:true,configurable:true});
  }
  if (!Object.hasOwn) Object.defineProperty(Object,'hasOwn',{
    value:(object,key) => Object.prototype.hasOwnProperty.call(object,key),writable:true,configurable:true
  });
})();
