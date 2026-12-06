import { db } from "./db";

/**
 * Publish rule: a product is live only while it has at least one approved image.
 * Also makes sure the best-scoring approved image is the primary one.
 */
export async function applyPublishRule(productId: string) {
  const product = await db.product.findUniqueOrThrow({ where: { id: productId }, include: { images: true } });
  const approved = product.images.filter((i) => i.status === "approved" && i.url4x5).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  if (approved.length && !approved.some((i) => i.isPrimary)) {
    await db.productImage.updateMany({ where: { productId }, data: { isPrimary: false } });
    await db.productImage.update({ where: { id: approved[0].id }, data: { isPrimary: true } });
  }
  if (product.status === "draft" && approved.length) {
    await db.product.update({ where: { id: productId }, data: { status: "active" } });
  } else if (product.status === "active" && !approved.length) {
    await db.product.update({ where: { id: productId }, data: { status: "draft" } });
  }
}
