const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JoiSchemaValidation, UserModel } = require('../../model/User');
const sendEmailVerificationOTP = require('../../helper/SendMail');
const EmailVerificationModel = require('../../model/otpModel');
const transporter = require('../../config/emailConfig');
const BlogModel = require('../../model/blog');
const fs = require("fs");
const path = require("path");

class AdminController {

    //Admin register form
    async AdminRegister(req, res) {
        try {
            res.render('admin/Admin_register', { // Renders views/admin/Admin_register.ejs
                title: 'Admin Register Page',
                message: req.flash('message')
            });
        } catch (error) {
            console.error(error);
        }
    }

    //create Admin register
    async AdminRegisterCreate(req, res) {
        try {
            const { error, value } = JoiSchemaValidation.validate(req.body)

            if (error) {
                return res.status(401).json({
                    message: error.details[0].message
                })
            }

            const { name, email, phone, password } = value;

            const salt = await bcrypt.genSalt(10);
            const hashPassword = await bcrypt.hash(password, salt);

            const user = await UserModel.create({
                name,
                email,
                phone,
                password: hashPassword
            })

            sendEmailVerificationOTP(req, user);

            if (user) {
                req.flash('message', "User data created successfully")
                return res.redirect('/admin/verify_otp')
            } else {
                req.flash('message', "failed to register")
                return res.redirect('/admin/register')
            }

        }
        catch (error) {
            console.log(error);

        }
    }


    //verify otp form
    async verifiotpForm(req, res) {
        try {
            res.render('admin/Admin_verify_Otp', {
                title: 'Admin verify otp page',
                message: req.flash('message')
            });
        } catch (error) {
            console.error(error);
        }
    }

    //email verified
    async verifiotp(req, res) {
        try {
            const { email, otp } = req.body;
            // Check if all required fields are provided
            if (!email || !otp) {
                req.flash('message', "All field are required")
                return res.redirect('/admin/verify_otp')
            }
            const existingUser = await UserModel.findOne({ email });

            // Check if email doesn't exists
            if (!existingUser) {
                req.flash('message', "Email does't exists")
                return res.redirect('/admin/verify_otp')
            }

            // Check if email is already verified
            if (existingUser.is_verified) {
                req.flash('message', "Email is already verified")
                return res.redirect('/admin/verify_otp')
            }
            // Check if there is a matching email verification OTP
            const emailVerification = await EmailVerificationModel.findOne({ userId: existingUser._id, otp });
            if (!emailVerification) {
                if (!existingUser.is_verified) {
                    // console.log(existingUser);
                    await sendEmailVerificationOTP(req, existingUser);
                    req.flash('message', "Invalid OTP, new OTP sent to your email")
                    return res.redirect('/admin/verify_otp')
                }
                req.flash('message', "Invalid OTP")
                return res.redirect('/admin/verify_otp')
            }
            // Check if OTP is expired
            const currentTime = new Date();
            // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
            const expirationTime = new Date(emailVerification.createdAt.getTime() + 15 * 60 * 1000);
            if (currentTime > expirationTime) {
                // OTP expired, send new OTP
                await sendEmailVerificationOTP(req, existingUser);
                req.flash('message', "OTP expired, new OTP sent to your email")
                return res.redirect('/admin/verify_otp')
            }
            // OTP is valid and not expired, mark email as verified
            existingUser.is_verified = true;
            await existingUser.save();

            // Delete email verification document
            await EmailVerificationModel.deleteMany({ userId: existingUser._id });
            req.flash('message', "Email verified successfully")
            return res.redirect('/admin/login')


        } catch (error) {
            console.error(error);
        }

    }


    //Admin login form
    async AdminLogin(req, res) {
        try {
            res.render('admin/Admin_login', {
                title: 'Admin login Page',
                message: req.flash('message')
            });
        } catch (error) {
            console.error(error);
        }
    }


    //create admin login
    async AdminLoginCreate(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                req.flash('message', 'all input fields is required')
                return res.redirect('/admin/login')
            }

            const user = await UserModel.findOne({ email });

            if (!user) {
                req.flash('message', 'User not found')
                return res.redirect('/admin/login')
            }


            const isMatchPassword = await bcrypt.compare(password, user.password)
            if (!isMatchPassword) {
                req.flash('message', 'invalid password');
                return res.redirect('/admin/login')

            }

            if (!user.is_verified) {
                req.flash('message', 'Email is not verified');
                return res.redirect('/admin/login')

            }

            //console.log(user.role);

            if (user.role == 'admin') {
                const token = jwt.sign({
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone
                }, "adminlogineuieioewhre", { expiresIn: "30d" })

                if (token) {
                    res.cookie('adminToken', token)
                    req.flash('message', 'login successfully')
                    res.redirect('/admin/dashboard')
                }

            } else {
                req.flash('message', 'you are not admin')
                return res.redirect('/admin/login')
            }

        } catch (err) {
            console.log(err);

        }
    }

    //forgot password link form
    async forgotPasswordLinkForm(req, res) {
        try {
            res.render('admin/Admin_ForgotPassword_link', {
                title: 'Admin Forgot Password link',
                message: req.flash('message')
            });
        } catch (error) {
            console.error(error);
        }
    }

    //reset password link
    async forgotPasswordLink(req, res) {
        try {
            const { email } = req.body;
            if (!email) {
                req.flash('message', "Email field is required")
                return res.redirect('/admin/forgot_password_link')
            }
            const user = await UserModel.findOne({ email });
            if (!user) {
                req.flash('message', "Email doesn't exist")
                return res.redirect('/admin/forgot_password_link')
            }
            // Generate token for password reset
            const secret = user._id + process.env.JWT_SECRET_KEY;
            const token = jwt.sign({ userID: user._id }, secret, { expiresIn: '20m' });
            // Reset Link and this link generate by frontend developer
            // const resetLink = `${process.env.FRONTEND_HOST}/account/reset-password-confirm/${user._id}/${token}`;
            const resetLink = `http://${req.headers.host}/admin/reset_password/${user.id}/${token}`;
            //console.log(resetLink);
            // Send password reset email  
            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: user.email,
                subject: "Password Reset Link",
                html: `<p>Hello ${user.name},</p><p>Please <a href="${resetLink}">Click here</a> to reset your password.</p>`
            });
            // Send success response
            req.flash('message', "Password reset link send your email. Please check your email.")
            return res.redirect('/admin/login')

        } catch (error) {
            console.log(error);

        }

    }

    //reset password form
    async resetPasswordForm(req, res) {
        try {
            const { id, token } = req.params;
            const user = await UserModel.findById(id);

            if (!user) {
                console.log("Invalid or expired password reset link.");
            }

            const secret = process.env.JWT_SECRET + user.password;
            jwt.verify(token, secret, (err, decoded) => {
                if (err) {
                    console.log("Invalid or expired password reset link.");
                }

                res.render('admin/Admin_reset_password', {
                    userId: id,
                    token: token,
                    message: null,
                    title: 'Admin Reset Password'
                });
            });
        } catch (error) {
            console.error(error);
        }
    }


    //reset password
    async resetPassword(req, res) {
        try {
            const { id, token } = req.params;
            const { password, confirm_password } = req.body;

            const user = await UserModel.findById(id);
            if (!user) {
                return res.render('admin/Admin_reset_password', {
                    userId: id,
                    token: token,
                    message: "Invalid password reset link."
                });
            }

            const new_secret = user._id + process.env.JWT_SECRET_KEY;
            try {
                jwt.verify(token, new_secret);
            } catch (jwtError) {
                console.error('JWT Verification Error:', jwtError.message);
                // Render the EJS page with an error message
                return res.render('admin/Admin_reset_password', {
                    userId: id,
                    token: token,
                    message: "Password reset link is invalid or has expired."
                });
            }

            if (!password || !confirm_password) {
                return res.render('admin/Admin_reset_password', {
                    userId: id,
                    token: token,
                    message: "New Password and Confirm New Password are required."
                });
            }
            if (password !== confirm_password) {
                return res.render('admin/Admin_reset_password', {
                    userId: id,
                    token: token,
                    message: "Passwords do not match."
                });
            }

            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);

            //Update user's password and save
            await user.save();

            req.flash('message', "Your password reset successfully")
            return res.redirect('/admin/login');

        } catch (error) {
            console.error('An unexpected error occurred:', error);
            return res.render('admin/Admin_reset_password', {
                userId: req.params.id,
                token: req.params.token,
                message: "Unable to reset password. Please try again later."
            });
        }
    }

    //Admin Dashboard
    async Admindashboard(req, res) {
        try {
            const totalBlogs = await BlogModel.countDocuments(); // Count all blogs
            res.render('admin/Admin_dashboard', {
                title: "admin_dashboard",
                data: req.admin,
                totalBlogs
            })
        } catch (error) {
            console.log(error);

        }
    }

    //Blog Section\\
    //Admin pending Blog
    async getPendingBlogs(req, res) {
        try {
            const blogs = await BlogModel.find({ status: 'pending' }).sort({ createdAt: -1 });

            res.render('admin/admin-pending-blogs', {
                title: "admin-pending-blogs",
                blogs,
                message: req.flash('message')
            });
        } catch (error) {
            console.log(error);
            req.flash('message', 'Error fetching pending blogs');
            res.redirect('/admin/dashboard');
        }
    }

    // Approve Blog
    async approveBlog(req, res) {
        try {
            const blogId = req.params.id;
            const blog = await BlogModel.findById(blogId);

            if (!blog) {
                req.flash('message', 'Blog not found');
                return res.redirect('/admin//all-blogs');
            }

            await BlogModel.findByIdAndUpdate(blogId, {
                status: 'approved',
                approvedAt: new Date()
            });
            req.flash('success', 'Blog approved successfully');
            res.redirect('/admin/all-blogs');
        } catch (error) {
            console.log(error);
            req.flash('message', 'Error approving blog');
            res.redirect('/admin/all-blogs');
        }
    }

    // Reject Blog
    async rejectBlog(req, res) {
        try {
            const blogId = req.params.id;
            const blog = await BlogModel.findById(blogId);

            if (!blog) {
                req.flash('message', 'Blog not found');
                return res.redirect('/admin/all-blogs');
            }

            await BlogModel.findByIdAndUpdate(blogId, {
                status: 'rejected',
                approvedAt: null
            });
            req.flash('success', 'Blog rejected successfully');
            res.redirect('/admin/all-blogs');
        } catch (error) {
            console.log(error);
            req.flash('message', 'Error rejecting blog');
            res.redirect('/admin/all-blogs');
        }
    }

    // Show all blogs grouped by status
    async getAllBlogs(req, res) {
        try {
            const pendingBlogs = await BlogModel.find({ status: 'pending' }).sort({ createdAt: -1 });
            const approvedBlogs = await BlogModel.find({ status: 'approved' }).sort({ createdAt: -1 });
            const rejectedBlogs = await BlogModel.find({ status: 'rejected' }).sort({ createdAt: -1 });

            res.render('admin/admin_all_blogs', {
                title: "All Blogs",
                pendingBlogs,
                approvedBlogs,
                rejectedBlogs,
                message: req.flash('message')
            });
        } catch (error) {
            console.log(error);
            req.flash('message', 'Error fetching blogs');
            res.redirect('/admin/dashboard');
        }
    }

    //logout
    async AdminLogout(req, res) {
        res.clearCookie('adminToken')
        res.redirect('/admin/login')
    }

}


module.exports = new AdminController()