const mongoose = require('mongoose')
const Schema = mongoose.Schema
const joi=require('joi');

const JoiSchemaValidation = joi.object({
    name: joi.string().required().min(3).max(20),
    email: joi.string()
        .email({ minDomainSegments: 2, tlds: { allow: ['com', 'net', 'in'] } }),
    phone: joi.string().required().min(10).max(10),
    password: joi.string().required().min(8).max(30).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/~`])[A-Za-z\d!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/~`]+$/).messages({
            'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
            'string.min': 'Password must be at least 8 characters long.',
            'string.max': 'Password cannot exceed 30 characters.',
            'any.required': 'Password is required.'})
})

const UserSchema = new Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    is_verified: {
        type: Boolean,
        default: false
    },
    role: {
        type: String,
        enum: ['admin', 'user'],
        default: 'user',
    },
    status: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
})

const UserModel = mongoose.model('user', UserSchema)
module.exports = { UserModel, JoiSchemaValidation }