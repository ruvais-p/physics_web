import { handleGetEntityImages, handlePostEntityImages } from '@/lib/entity-gallery';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  return handleGetEntityImages('centres', id);
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  return handlePostEntityImages('centres', id, request);
}
