const express=require('express');
const userAuth = require('../../middleware/userAuth');
const UserController = require('../../controller/user/UserController');
const router=express.Router();

router.get('/register',UserController.UserRegister);
router.post('/register/create',UserController.UserRegisterCreate)

router.get('/verify_otp',UserController.verifiotpForm)
router.post('/verify_otp/create',UserController.verifiotp)

router.get('/login',UserController.UserLogin)
router.post('/login/create',UserController.UserLoginCreate)

router.get('/forgot_password_link',UserController.forgotPasswordLinkForm);
router.post('/forgot_password_link/create',UserController.forgotPasswordLink);

router.get('/reset_password/:id/:token',UserController.resetPasswordForm);
router.post('/reset_password/:id/:token',UserController.resetPassword);


router.get('/edit_user/:id',userAuth,UserController.editUser);
router.get('/edit_user/update/:id',userAuth,UserController.updateUser);

//dashboard
router.get('/dashboard', userAuth,UserController.Userdashboard)

//all blogs
router.get('/blogs',UserController.getApprovedBlogs);

router.get('/logout',userAuth,UserController.UserLogout)

module.exports=router