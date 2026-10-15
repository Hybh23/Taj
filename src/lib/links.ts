// روابط الصفحات. الموقع صفحات جاهزة، فالمنتج والقسم يتحددوا من الرابط (?slug=...)
export const productHref = (slug: string) => `/product/?slug=${encodeURIComponent(slug)}`;
export const categoryHref = (slug: string) => `/category/?slug=${encodeURIComponent(slug)}`;
export const orderHref = (token: string) => `/order/?token=${encodeURIComponent(token)}`;
export const adminOrderHref = (id: string) => `/admin/orders/view/?id=${encodeURIComponent(id)}`;
export const adminProductHref = (id: string) => `/admin/products/edit/?id=${encodeURIComponent(id)}`;
export const adminPrintHref = (id: string) => `/admin/print/?id=${encodeURIComponent(id)}`;
