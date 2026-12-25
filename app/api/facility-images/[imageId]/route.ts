import { handleUpdateEntityImage, handleDeleteEntityImage } from '@/lib/entity-gallery';

interface Params {
  params: Promise<{ imageId: string }>;
}

export async function PUT(request: Request, { params }: Params) {
  const { imageId } = await params;
  return handleUpdateEntityImage('facilities', imageId, request);
}

export async function DELETE(_request: Request, { params }: Params) {
  const { imageId } = await params;
  return handleDeleteEntityImage('facilities', imageId);
}
