const jwt = require('jsonwebtoken')


const userAuth = (req, res, next) => {
  if (req.cookies && req.cookies.userToken) {
    jwt.verify(req.cookies.userToken,
      process.env.JWT_TOKEN_SECRET_KEY,
      (err, data) => {
        if (!err) {
          req.user = data;
          next();
          console.log('user data', req.user);
        } else {
          req.flash("message", "You need to login first!!");
          res.redirect("/login");
        }
      }


    );
  } else {
    console.log("admin cookie data not found");
    req.flash("message", "You need to login first!!");
    res.redirect("/login");
  }
};


module.exports = userAuth