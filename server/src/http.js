/** Error con código HTTP; el manejador central lo convierte en JSON. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const bad = (msg) => new HttpError(400, msg);
export const notFound = (msg) => new HttpError(404, msg);

export const isText = (v, max = 120) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
export const isNum = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
export const oneOf = (v, list) => list.includes(v);
