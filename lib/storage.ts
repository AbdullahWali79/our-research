import "server-only";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const BUCKET = "uploads";
export const MAX_FILE = 50 * 1024 * 1024;

let client: S3Client | undefined;
const s3 = () =>
  (client ??= new S3Client({
    forcePathStyle: true,
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    // AWS_REGION is reserved on Vercel, so production sets NEON_S3_* copies.
    region: process.env.NEON_S3_REGION ?? process.env.AWS_REGION,
    credentials: {
      accessKeyId: (process.env.NEON_S3_ACCESS_KEY_ID ?? process.env.AWS_ACCESS_KEY_ID)!,
      secretAccessKey: (process.env.NEON_S3_SECRET_ACCESS_KEY ?? process.env.AWS_SECRET_ACCESS_KEY)!,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
  }));

export const uploadUrl = (key: string, contentType: string, size: number) =>
  getSignedUrl(s3(), new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: contentType, ContentLength: size }),
    { expiresIn: 600, signableHeaders: new Set(["content-type", "content-length", "host"]) });

export async function objectSize(key: string) {
  try {
    return (await s3().send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }))).ContentLength ?? null;
  } catch {
    return null;
  }
}

export const downloadUrl = (key: string, name: string) =>
  getSignedUrl(s3(), new GetObjectCommand({
    Bucket: BUCKET, Key: key,
    ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
  }), { expiresIn: 300 });
