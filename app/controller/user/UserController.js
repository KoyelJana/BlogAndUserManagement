const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendEmailVerificationOTP = require('../../helper/SendMail');
const EmailVerificationModel = require('../../model/otpModel');
const transporter = require('../../config/emailConfig');
const { JoiSchemaValidation, UserModel } = require('../../model/User');
const BlogModel = require('../../model/blog');

class UserController {

    //User register form
    async UserRegister(req, res) {
        try {
            res.render('user/User_register', {
                title: 'User Register Page',
                message: req.flash('message'),
                activePage: "User_register"
            });
        } catch (error) {
            console.error(error);
        }
    }

    //create User register
    async UserRegisterCreate(req, res) {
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
                return res.redirect('/verify_otp')
            } else {
                req.flash('message', "Failed to register")
                return res.redirect('/register')
            }

        }
        catch (error) {
            console.log(error);

        }
    }


    //verify otp form
    async verifiotpForm(req, res) {
        try {
            res.render('user/User_verify_Otp', {
                title: 'User verify otp page',
                message: req.flash('message'),
                activePage: "User_verify_Otp"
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
                return res.redirect('/verify_otp')
            }
            const existingUser = await UserModel.findOne({ email });

            // Check if email doesn't exists
            if (!existingUser) {
                req.flash('message', "Email does't exists")
                return res.redirect('/verify_otp')
            }

            // Check if email is already verified
            if (existingUser.is_verified) {
                req.flash('message', "Email is already verified")
                return res.redirect('/verify_otp')
            }
            // Check if there is a matching email verification OTP
            const emailVerification = await EmailVerificationModel.findOne({ userId: existingUser._id, otp });
            if (!emailVerification) {
                if (!existingUser.is_verified) {
                    // console.log(existingUser);
                    await sendEmailVerificationOTP(req, existingUser);
                    req.flash('message', "Invalid OTP, new OTP sent to your email")
                    return res.redirect('/verify_otp')
                }
                req.flash('message', "Invalid OTP")
                return res.redirect('/verify_otp')
            }
            // Check if OTP is expired
            const currentTime = new Date();
            // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
            const expirationTime = new Date(emailVerification.createdAt.getTime() + 15 * 60 * 1000);
            if (currentTime > expirationTime) {
                // OTP expired, send new OTP
                await sendEmailVerificationOTP(req, existingUser);
                req.flash('message', "OTP expired, new OTP sent to your email")
                return res.redirect('/verify_otp')
            }
            // OTP is valid and not expired, mark email as verified
            existingUser.is_verified = true;
            await existingUser.save();

            // Delete email verification document
            await EmailVerificationModel.deleteMany({ userId: existingUser._id });
            req.flash('message', "Email verified successfully")
            return res.redirect('/login')


        } catch (error) {
            console.error(error);
        }

    }


    //User login form
    async UserLogin(req, res) {
        try {
            res.render('user/User_login', {
                title: 'User login Page',
                message: req.flash('message'),
                activePage: "User_login"
            });
        } catch (error) {
            console.error(error);
        }
    }


    //create User login
    async UserLoginCreate(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                req.flash('message', 'All input fields is required')
                return res.redirect('/login')
            }

            const user = await UserModel.findOne({ email });

            if (!user) {
                req.flash('message', 'User not found')
                return res.redirect('/login')
            }


            const isMatchPassword = await bcrypt.compare(password, user.password)
            if (!isMatchPassword) {
                req.flash('message', 'Invalid password');
                return res.redirect('/login')

            }

            if (!user.is_verified) {
                req.flash('message', 'Email is not verified');
                return res.redirect('/login')

            }



            const token = jwt.sign({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone
            }, process.env.JWT_TOKEN_SECRET_KEY, { expiresIn: "3h" })

            if (token) {
                res.cookie('userToken', token)
                req.session.user = {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone
                };

                req.session.save(err => {
                    if (err) {
                        console.error('Session save error:', err);
                        req.flash('message', 'Login failed, please try again.');
                        return res.redirect('/login');
                    }
                    res.redirect('/dashboard');
                });
            }


        } catch (err) {
            console.log(err);

        }
    }

    //forgot password link form
    async forgotPasswordLinkForm(req, res) {
        try {
            res.render('user/User_ForgotPassword_link', {
                title: 'User Forgot Password link',
                message: req.flash('message'),
                activePage: "User_ForgotPassword_link"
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
                return res.redirect('/forgot_password_link')
            }
            const user = await UserModel.findOne({ email });
            if (!user) {
                req.flash('message', "Email doesn't exist")
                return res.redirect('/forgot_password_link')
            }
            // Generate token for password reset
            const secret = user._id + process.env.JWT_SECRET_KEY;
            const token = jwt.sign({ userID: user._id }, secret, { expiresIn: '20m' });
            // Reset Link and this link generate by frontend developer
            // const resetLink = `${process.env.FRONTEND_HOST}/account/reset-password-confirm/${user._id}/${token}`;
            const resetLink = `http://${req.headers.host}/reset_password/${user.id}/${token}`;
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
            return res.redirect('/login')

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

                res.render('user/User_reset_password', {
                    userId: id,
                    token: token,
                    message: null,
                    title: 'User Reset Password',
                    activePage: "User_reset_password"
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
                return res.render('user/User_reset_password', {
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
                return res.render('user/User_reset_password', {
                    userId: id,
                    token: token,
                    message: "Password reset link is invalid or has expired."
                });
            }

            if (!password || !confirm_password) {
                return res.render('user/User_reset_password', {
                    userId: id,
                    token: token,
                    message: "New Password and Confirm New Password are required."
                });
            }
            if (password !== confirm_password) {
                return res.render('user/User_reset_password', {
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
            return res.redirect('/login');

        } catch (error) {
            console.error('An unexpected error occurred:', error);
            return res.render('user/User_reset_password', {
                userId: req.params.id,
                token: req.params.token,
                message: "Unable to reset password. Please try again later."
            });
        }
    }

    //User profile edit form
    async editUser(req, res) {
        try {
            const userdata = await UserModel.findById(req.params.id);
            if (userdata) {
                res.render('user/edit_User', {
                    title: 'User profile edit Page',
                    message: req.flash('message'),
                    data: userdata
                });
            }
        } catch (error) {
            console.error(error);
        }
    }

    //User profile update
    async updateUser(req, res) {
        try {
            const id = req.params.id;
            const user = await UserModel.findByIdAndUpdate(id, req.body);
            if (user) {
                req.flash('message', 'User profile updated successfully');
                return res.redirect('/');
            }
            else {
                req.flash('message', 'User profile not updated');
                return res.redirect('/edit_user');
            }
        } catch (error) {
            console.error(error);
        }
    }

    //logout
    async UserLogout(req, res) {
        req.session.destroy(err => {
            if (err) {
                console.error(err);
                return res.redirect('/');
            }
            res.clearCookie('userToken');
            res.redirect('/login');
        });
    }

    //User Dashboard
    async Userdashboard(req, res) {
        try {
            res.render('user/User_dashboard', {
                title: "user_dashboard",
                data: req.user
            })
        } catch (error) {
            console.log(error);

        }
    }

    async UserDetails(req, res) {
        try {
            const user=UserModel.find();
            res.render('user/User_details', {
                user,
                data: req.user
            })
        } catch (error) {
            console.log(error);

        }
    }

    // Approved Blogs
    async getApprovedBlogs(req, res) {
        try {
            const blogs = await BlogModel.find({ status: 'approved' }).sort({ createdAt: -1 });
            res.render('user/all_Approve_Blogs', { 
                blogs, 
                title: 'All Approve Blogs', 
                message: req.flash('message'),
                data: req.user 
            });
        } catch (error) {
            console.error(error);
        }
    }

}


module.exports = new UserController()