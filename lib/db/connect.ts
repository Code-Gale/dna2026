import mongoose from 'mongoose'

declare global {
  // eslint-disable-next-line no-var
  var mongooseConn: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
}

const globalStore = global.mongooseConn ?? { conn: null, promise: null }
global.mongooseConn = globalStore

export async function connectDb(uri: string) {
  if (globalStore.conn) return globalStore.conn
  if (!globalStore.promise) {
    globalStore.promise = mongoose.connect(uri, {
      bufferCommands: false,
    })
  }
  globalStore.conn = await globalStore.promise
  return globalStore.conn
}