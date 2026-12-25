import { handleGetEntityImages, handlePostEntityImages } from '@/lib/entity-gallery';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  return handleGetEntityImages('facilities', id);
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  return handlePostEntityImages('facilities', id, request);
}
