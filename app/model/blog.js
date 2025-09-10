const mongoose = require('mongoose');
const Schema= mongoose.Schema

const BlogSchema = new Schema({
    title: {
        type: String,
        required: true
    },
    image: {
        type: String,
        required: true
    },
    subtitle: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    userName: {
        type: String,
        required: true
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    },
    approvedAt: { 
        type: Date 
    }
}, {
    timestamps: true
});



const BlogModel=mongoose.model('blog', BlogSchema);


module.exports = BlogModel