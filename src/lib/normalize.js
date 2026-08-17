export function unwrapData(res) {
  return res?.data ?? res;
}

export function unwrapList(res) {
  const value = unwrapData(res);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.categories)) return value.categories;
  if (Array.isArray(value?.products)) return value.products;
  if (Array.isArray(value?.images)) return value.images;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  return [];
}

export function getProductImage(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  const direct = [
    value.imageUrl, value.image_url, value.productImageUrl, value.product_image_url,
    value.secure_url, value.secureUrl, value.url, value.image, value.src,
  ].find((v) => typeof v === "string" && v.trim());
  if (direct) return direct;
  if (Array.isArray(value.images) && value.images.length) return getProductImage(value.images[0]);
  if (value.data) return getProductImage(value.data);
  return null;
}

export const imageUrl = getProductImage;

export function productImageUrl(product, images = []) {
  const direct = getProductImage(product);
  if (direct) return direct;
  const list = Array.isArray(product?.images) ? product.images : images;
  return getProductImage(list?.[0]);
}

export function normalizeCartItem(item) {
  const product = item?.product || item;
  const productId = item?.productId ?? item?.product_id ?? product?.id;
  const quantity = Number(item?.quantity ?? 0);
  const price = item?.price ?? item?.productPrice ?? item?.product_price ?? product?.price ?? 0;
  return {
    ...item,
    productId,
    name: item?.name ?? item?.productName ?? item?.product_name ?? product?.name ?? "",
    price,
    quantity,
    stock: Number(item?.stock ?? product?.stock ?? 0),
    status: item?.status ?? product?.status ?? null,
    imageUrl: imageUrl(item) || imageUrl(product),
    subtotal: Number(item?.subtotal ?? Number(price) * quantity),
  };
}
