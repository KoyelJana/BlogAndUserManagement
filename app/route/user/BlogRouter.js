const express = require('express');
const router = express.Router();
const Image = require('../../helper/Image');
const BlogController = require('../../controller/user/BlogController');
const requireLogin = require('../../middleware/requireLogin');
const checkBlogOwnerShip = require('../../middleware/checkBlogOwnerShip');

router.get('/blogs/create', requireLogin, (req, res) => {
    res.render('user/blogs', { user: req.session.user , title:"Create_Blog",  message: req.flash('message')});
});
// Public
router.post('/blogs/create', requireLogin, Image.single('image'), BlogController.submitBlog);

// router.get('/blogs', BlogController.getApprovedBlogs);

//my blogs
router.get('/my_blogs', requireLogin, BlogController.myBlogs);
router.get('/blogs/edit/:id', requireLogin, checkBlogOwnerShip, BlogController.editBlog);
router.post('/blogs/update/:id', requireLogin, checkBlogOwnerShip, Image.single('image'), BlogController.updateBlog);
router.post('/blogs/delete/:id', requireLogin, checkBlogOwnerShip, BlogController.deleteBlog);
router.get('/blog_details/:id', BlogController.blogDetails);




module.exports = router;
