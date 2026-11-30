import { mkdir, writeFile, readFile } from 'fs/promises'
import path from 'path'
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { getEnv } from '@/config/env'

const mockRoot = path.join(process.cwd(), '.storage')

function getS3Client() {
  const env = getEnv()
  if (env.STORAGE_MOCK || !env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    return null
  }
  return new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: env.S3_FORCE_PATH_STYLE ?? true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  })
}

async function mockWrite(key: string, body: Buffer, contentType: string) {
  const filePath = path.join(mockRoot, key)
  await mkdir(path.dirname(filePath), { recursive: true })
  await writeFile(filePath, body)
  return { key, contentType, mock: true }
}

async function mockRead(key: string) {
  const filePath = path.join(mockRoot, key)
  return readFile(filePath)
}

export async function putPrivateObject(key: string, body: Buffer, contentType: string) {
  const client = getS3Client()
  const env = getEnv()
  if (!client) {
    return mockWrite(key, body, contentType)
  }
  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET!,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  )
  return { key, contentType, mock: false }
}

export async function getPrivateObjectBuffer(key: string) {
  const client = getS3Client()
  const env = getEnv()
  if (!client) {
    return mockRead(key)
  }
  const response = await client.send(
    new GetObjectCommand({
      Bucket: env.S3_BUCKET!,
      Key: key,
    })
  )
  const bytes = await response.Body?.transformToByteArray()
  if (!bytes) throw new Error('Empty object body')
  return Buffer.from(bytes)
}

export function mockStorageObjectPath(key: string) {
  return `/api/admin/storage/mock?key=${encodeURIComponent(key)}`
}

export async function getPrivateObjectSignedUrl(key: string, expiresIn = 300) {
  const client = getS3Client()
  const env = getEnv()
  if (!client) {
    const base = env.AUTH_URL?.replace(/\/$/, '')
    if (!base) return mockStorageObjectPath(key)
    return `${base}${mockStorageObjectPath(key)}`
  }
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: env.S3_BUCKET!,
      Key: key,
    }),
    { expiresIn }
  )
}