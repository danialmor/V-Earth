import { bindings, defineConfig } from "cf/config";

// Proposed only. Before deployment confirm account is Workers Free,
// namespace IDs are unused and the account owner authorizes this Worker.
export default defineConfig({
 worker:{
  name:"vearth-nasa-tile-relay",
  entrypoint:"./worker.mjs",
  compatibilityDate:"2026-12-27",
  env:{
   REQUEST_LIMITER: bindings.rateLimit({namespace:"69054001",simple:{limit:60,period:60}}),
   MISS_LIMITER: bindings.rateLimit({namespace:"69054002",simple:{limit:120,period:60}}),
  },
  observability:{enabled:true,headSamplingRate:0.01,redactQueryString:true,logs:{enabled:true,invocationLogs:false},traces:{enabled:true,headSamplingRate:0.01}}
 }
});
