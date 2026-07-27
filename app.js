const express = require("express");
const app = express();
const cookieParser = require("cookie-parser");
const userModel = require("./models/user");
const postModel = require("./models/post");
const path = require("path");
const user = require("./models/user");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());

app.get("/", (req, res) => {
    res.render("index");
});

app.post("/register", async (req, res) => {
    let { username, email, password, name, age } = req.body;
    const user = await userModel.findOne({ email });

    if (user) return res.status(500).send("user already registered");
    bcrypt.genSalt(10, (err, salt) => {
        bcrypt.hash(password, salt, async (err, hash) => {
            const user = await userModel.create({
                username,
                email,
                name,
                age,
                password: hash
            });

            let token = jwt.sign({ email: email, userid: user._id }, "shhhh");
            res.cookie("token", token);
            res.send("user registered");
        });
    });
});

app.get("/login" ,(req, res) => {
    res.render("login");
});

app.get("/profile", isLoggedIn , async (req,res)=>{
    let user = await userModel.findOne({email: req.user.email}).populate("posts")
    res.render("profile", {user});
})

app.get("/like/:id", isLoggedIn , async (req,res)=>{
    let post = await postModel.findOne({_id: req.params.id}).populate("user")

    if(post.likes.indexOf(req.user.userid) === -1){
        post.likes.push(req.user.userid);
    }else{
        post.likes.splice(post.likes.indexOf(req.user.userid, 1));
    }

    // console.log(post._id)

    await post.save();
    res.redirect("/profile");
})


app.get("/edit/:id", isLoggedIn , async (req,res)=>{
    let post = await postModel.findOne({_id: req.params.id}).populate("user")

    res.render("edit", {post})
})


app.post("/update/:id", isLoggedIn , async (req,res)=>{
    let post = await postModel.findOneAndUpdate({_id: req.params.id}, {content: req.body.content});
    res.redirect("/profile")
})

app.post("/post", isLoggedIn , async (req,res)=>{
    let user = await userModel.findOne({email: req.user.email});
    let {content} = req.body;
    let post = await postModel.create({
        user: user._id,
        content
    })

    user.posts.push(post._id);
    await user.save();
    res.redirect("/profile");
})

app.post("/login", async (req, res) => {
    let {email, password} = req.body;
    const user = await userModel.findOne({ email });

    bcrypt.compare(password, user.password, (err, result)=>{
        if(result) {
            let token = jwt.sign({ email: email, userid: user._id }, "shhhh");
            res.cookie("token", token);
            res.status(200).redirect("/profile")
        } // true condition
        else res.redirect("/login")
    })
});

app.get("/logout", (req,res)=>{
    res.clearCookie("token")
    res.redirect("/login")
})

function isLoggedIn(req, res, next) {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).redirect("/login");
    }

    try {
        const data = jwt.verify(token, "shhhh");
        req.user = data;
        next();
    } catch (err) {
        return res.status(401).send("Invalid token");
    }
}

app.listen(3000, ()=>{
    console.log("It's working!!!");
});
