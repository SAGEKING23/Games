import {build} from './terrain.js'
self.onmessage=({data:[x,z,world,stride]})=>{
 let data=build(x,z,world,stride)
 self.postMessage({x,z,world,stride,data},Object.values(data).map(a=>a.buffer))
}
