const express = require('express')
const dotenv = require('dotenv').config()
const ejs = require('ejs')
const dbCon = require('./app/config/dbcon')
const path = require('path')
const flash = require('connect-flash')
const session = require('express-session')
const cookieParser = require('cookie-parser')
const bodyParser = require('body-parser')
const MongoStore = require('connect-mongo')


const app = express()
dbCon()

app.use(session({
    secret: process.env.SESSION_SECRET || 'yoursecretkey',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URL }),
    cookie: {
        maxAge: 1000 * 60 * 60 * 24, // 1 day
        httpOnly: true,
        secure: false // set true only if HTTPS
    }
}));
app.use(cookieParser())

app.set('view engine', 'ejs')
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(flash())

app.use(express.static('public'))

app.use('/uploads', express.static(path.join(__dirname, '/uploads')))


//User Route
const UserRoute = require('./app/route/user/UserRouter');
app.use(UserRoute);

//Blog Route
const BlogRoute = require('./app/route/user/BlogRouter');
app.use(BlogRoute);

//Admin Route
const AdminRoute = require('./app/route/admin/AdminRouter');
app.use("/admin", AdminRoute);


const port = 3020

app.listen(port, () => {
    console.log(`Server running port ${port}`)
})