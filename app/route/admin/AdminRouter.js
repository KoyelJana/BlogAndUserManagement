const express = require('express');
const AdminController = require('../../controller/admin/AdminController');
const adminAuth = require('../../middleware/adminAuth');
const router = express.Router();

router.get('/register', AdminController.AdminRegister)
router.post('/register/create', AdminController.AdminRegisterCreate)

router.get('/verify_otp', AdminController.verifiotpForm)
router.post('/verify_otp/create', AdminController.verifiotp)

router.get('/login', AdminController.AdminLogin)
router.post('/login/create', AdminController.AdminLoginCreate)

router.get('/forgot_password_link', AdminController.forgotPasswordLinkForm);
router.post('/forgot_password_link/create', AdminController.forgotPasswordLink);

router.get('/reset_password/:id/:token', AdminController.resetPasswordForm);
router.post('/reset_password/:id/:token', AdminController.resetPassword);

router.get('/dashboard', adminAuth, AdminController.Admindashboard)

//blog
router.get('/pending-blogs', adminAuth, AdminController.getPendingBlogs);
router.post('/approve/:id', adminAuth, AdminController.approveBlog);
router.post('/reject/:id', adminAuth, AdminController.rejectBlog);
router.get('/all-blogs', adminAuth, AdminController.getAllBlogs);


//logout
router.get('/logout', adminAuth, AdminController.AdminLogout)

module.exports = router