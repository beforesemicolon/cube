import { cartesianModel, pieModel } from '../../components/charts/model.js'
import { chartEngine } from '../../components/charts/engine.js'

const key = Symbol.for('beforesemicolon.cube.chart-runtime')
Object.defineProperty(globalThis, key, {
    value: { cartesianModel, pieModel, chartEngine },
    configurable: true,
})
globalThis.dispatchEvent?.(new Event('bfs:cube:chart-ready'))
