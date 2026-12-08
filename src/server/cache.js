import NodeCache from "node-cache";

export const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
export const performanceCache = new NodeCache({ stdTTL: 0 });
