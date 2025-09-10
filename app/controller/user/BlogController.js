// BlogController.js
const Blog = require('../../model/blog');
const path = require('path');
const fs = require('fs');

class BlogController {

    //public
    // Create blog (user must already be logged in via middleware)
    async submitBlog(req, res) {
        try {
            const { title, subtitle, content } = req.body;
            const image = req.file ? `/uploads/${req.file.filename}` : '';

            const blog = new Blog({
                title,
                subtitle,
                image,
                content,
                userId: req.session.user._id,   // get from session user object
                userName: req.session.user.name, // get from session user object
                createdAt: new Date()
            });

            await blog.save();
            req.flash('message', "Blog created successfully")
            res.redirect('/my_blogs?submitted=true');
        } catch (error) {
            console.error(error);
            res.status(500).send('Error creating blog');
        }
    }

    // Approved Blogs
    // async getApprovedBlogs(req, res) {
    //     try {
    //         const blogs = await Blog.find({ status: 'approved' }).sort({ createdAt: -1 });
    //         res.render('user/all_Approve_Blogs', { blogs, title: 'All Approve Blogs',  data: req.user});
    //     } catch (error) {
    //         console.error(error);
    //         res.render('frontend/all_Approve_Blogs', { blogs: [], user: req.session.user || null });
    //     }
    // }


    //my blogs
    // Show logged-in user's blogs
    async myBlogs(req, res) {
        try {
            const blogs = await Blog.find({ userId: req.session.user._id }).sort({ createdAt: -1 });
            res.render('user/myBlogs', {
                activePage: "myBlogs", 
                blogs, 
                user: req.session.user,
                title: 'My Blog',
                message: req.flash('message')
                // activePage: "myBlogs" 
            });
        } catch (error) {
            console.log(error);
        }
    }


    // Edit Blog Form
    async editBlog(req, res) {
        try {
            // if (!req.user) {
            //     return res.redirect('/login')
            // }

            // const blog = await Blog.findById(req.params.id);
            // if (!blog || blog.userId.toString() !== req.user._id.toString()) {
            //     return res.status(403).send("Unauthorized");
            // }
            res.render('user/editBlog', { activePage: "editBlog", title: 'Edit blog', message: req.flash('message'), user: req.session.user, blog: req.blog });
        } catch (error) {
            console.log(error);
        }
    }

    // Update Blog
    async updateBlog(req, res) {
        try {
            const blog = await Blog.findById(req.params.id);
            if (!blog) {
                return res.status(404).send('Blog not found');
            }
            if (blog.userId.toString() !== req.session.user._id.toString()) {
                return res.status(403).send('You are not allowed to modify this blog');
            }
            const id = req.params.id;
            const item = await Blog.findById(id);

            // If old image exists, delete it
            if (req.file && item.image) {
                const imageFileName = path.basename(item.image);
                const imagePath = path.join(__dirname, '..', '..', '..', 'uploads', imageFileName);
                fs.unlink(imagePath, (error) => {
                    if (error) {
                        console.log("Failed to delete old image");
                    } else {
                        console.log("Old image deleted successfully");
                    }
                });
            }

            // Update fields
            item.title = req.body.title;
            item.subtitle = req.body.subtitle;
            item.content = req.body.content;

            // Update image only if a new one was uploaded
            if (req.file) {
                item.image = `/uploads/${req.file.filename}`;
            }

            await item.save();

            req.flash('message', 'Blog updated successfully');
            res.redirect('/my_blogs');
        } catch (error) {
            console.log(error);
        }
    }

    // Delete Blog
    async deleteBlog(req, res) {
        try {
            const blog = await Blog.findById(req.params.id);
            if (!blog) {
                return res.status(404).send('Blog not found');
            }
            if (blog.userId.toString() !== req.session.user._id.toString()) {
                return res.status(403).send('You are not allowed to modify this blog');
            }
            const id = req.params.id;
            const item = await Blog.findById(id);

            // If old image exists, delete it
            if (req.file && item.image) {
                const imageFileName = path.basename(item.image);
                const imagePath = path.join(__dirname, '..', '..', '..', 'uploads', imageFileName);
                fs.unlink(imagePath, (error) => {
                    if (error) {
                        console.log("Failed to delete old image");
                    } else {
                        console.log("Old image deleted successfully");
                    }
                });
            }
            await req.blog.deleteOne();
            req.flash('message', 'Blog deleted successfully');
            res.redirect('/my_blogs');
        } catch (error) {
            console.log(error);
        }
    }

    async blogDetails(req, res) {
        try {
            const blog = await Blog.findById(req.params.id);
            if (!blog) {
                return res.status(404).send("Blog not found");
            }

            res.render("user/blogDetails", {
                activePage: "blogDetails_withComment",
                blog,
                user: req.session.user || null,
                title: 'blog_details', 
                message: req.flash('message'),
            });
        } catch (error) {
            console.error(error);
            res.status(500).send("Error loading blog details");
        }
    }
}

module.exports = new BlogController();
