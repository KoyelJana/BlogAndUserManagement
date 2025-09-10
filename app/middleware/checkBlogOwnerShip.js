// middlewares/checkBlogOwnership.js
const Blog = require('../model/blog');

module.exports = async function checkBlogOwnership(req, res, next) {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            req.flash('message', 'Blog not found');
            return res.redirect('/');
        }

        // Compare the logged in user ID with blog's userId
        if (blog.userId.toString() !== req.session.user._id) {
            req.flash('message', 'You are not allowed to do that');
            return res.redirect('/');
        }

        req.blog = blog; // Pass blog to next middleware/controller
        next();
    } catch (err) {
        console.error(err);
        req.flash('message', 'Something went wrong');
        res.redirect('/');
    }
};
