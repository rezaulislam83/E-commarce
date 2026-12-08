import express from 'express';
import multer from 'multer';
import * as adminCtrl from '../controllers/adminController';
import * as storeCtrl from '../controllers/storeController';
import { adminLoginRateLimiter, requireAdmin } from '../middleware/security';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(null, allowed.includes(file.mimetype));
  },
});

export const apiRouter = express.Router();

// ---------- Public Storefront APIs ----------
apiRouter.get('/bootstrap', storeCtrl.getBootstrap);
apiRouter.post('/lang', storeCtrl.setLanguage);
apiRouter.get('/products', storeCtrl.listProducts);
apiRouter.get('/products/:slug', storeCtrl.getProductDetail);

apiRouter.get('/cart', storeCtrl.getCart);
apiRouter.post('/cart/items', storeCtrl.addCartItem);
apiRouter.patch('/cart/items', storeCtrl.updateCartItem);
apiRouter.delete('/cart/items', storeCtrl.removeCartItem);
apiRouter.post('/cart/coupon', storeCtrl.applyCartCoupon);
apiRouter.delete('/cart/coupon', storeCtrl.removeCartCoupon);

apiRouter.post('/orders', storeCtrl.placeOrder);
apiRouter.get('/orders/:orderNumber', storeCtrl.getOrderSummary);
apiRouter.post('/orders/track', storeCtrl.trackOrder);
apiRouter.post('/reviews', storeCtrl.submitReview);
apiRouter.post('/contact', storeCtrl.submitContactMessage);

// ---------- Admin Auth APIs ----------
apiRouter.get('/admin/auth/status', adminCtrl.getAdminAuthStatus);
apiRouter.post('/admin/auth/setup', adminLoginRateLimiter, adminCtrl.setupFirstAdmin);
apiRouter.post('/admin/auth/login', adminLoginRateLimiter, adminCtrl.adminLogin);
apiRouter.post('/admin/auth/logout', adminCtrl.adminLogout);

// ---------- Protected Admin APIs ----------
apiRouter.use('/admin', requireAdmin);
apiRouter.post('/admin/auth/password', adminCtrl.changeAdminPassword);
apiRouter.get('/admin/dashboard', adminCtrl.getDashboardStats);
apiRouter.get('/admin/reports', adminCtrl.getSalesReports);

apiRouter.get('/admin/orders', adminCtrl.listAdminOrders);
apiRouter.get('/admin/orders/export/csv', adminCtrl.exportOrdersCsv);
apiRouter.patch('/admin/orders/:id/status', adminCtrl.updateOrderStatus);
apiRouter.patch('/admin/orders/:id/note', adminCtrl.updateOrderNote);

apiRouter.get('/admin/products', adminCtrl.listAdminProducts);
apiRouter.post('/admin/products', adminCtrl.createProduct);
apiRouter.put('/admin/products/:id', adminCtrl.updateProduct);
apiRouter.delete('/admin/products/:id', adminCtrl.deleteProduct);
apiRouter.post('/admin/upload', upload.single('image'), adminCtrl.uploadProductImage);

apiRouter.get('/admin/categories', adminCtrl.listAdminCategories);
apiRouter.post('/admin/categories', adminCtrl.createCategory);
apiRouter.put('/admin/categories/:id', adminCtrl.updateCategory);
apiRouter.delete('/admin/categories/:id', adminCtrl.deleteCategory);

apiRouter.get('/admin/coupons', adminCtrl.listAdminCoupons);
apiRouter.post('/admin/coupons', adminCtrl.createCoupon);
apiRouter.put('/admin/coupons/:id', adminCtrl.updateCoupon);
apiRouter.delete('/admin/coupons/:id', adminCtrl.deleteCoupon);

apiRouter.get('/admin/banners', adminCtrl.listAdminBanners);
apiRouter.post('/admin/banners', adminCtrl.createBanner);
apiRouter.put('/admin/banners/:id', adminCtrl.updateBanner);
apiRouter.delete('/admin/banners/:id', adminCtrl.deleteBanner);

apiRouter.get('/admin/reviews', adminCtrl.listAdminReviews);
apiRouter.patch('/admin/reviews/:id/approve', adminCtrl.approveReview);
apiRouter.delete('/admin/reviews/:id', adminCtrl.deleteReview);

apiRouter.get('/admin/settings', adminCtrl.getAdminSettings);
apiRouter.put('/admin/settings', adminCtrl.updateAdminSettings);
apiRouter.get('/admin/activity-logs', adminCtrl.listActivityLogs);
