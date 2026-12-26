import { mergeConfig } from 'vite'
import base from './vite.config'
export default mergeConfig(base as never, { cacheDir: './.vite', server: { port: 5196, strictPort: true, fs: { allow: ['..'] } } })
