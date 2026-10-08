import mongoose from "mongoose";
import { encrypt } from "../utils/encryption";
import { sendMail, renderMailHtml } from "../utils/mail/mail";
import { CLIENT_HOST, EMAIL_SMTP_USER } from "../utils/env";

export interface User {
  fullname: string;
  username: string;
  email: string;
  password: string;
  role: string;
  avatar: string;
  isActive: boolean;
  activationToken: string;
  createdAt?: string;
}

const Schema = mongoose.Schema;

const UserSchema = new Schema<User>(
  {
    fullname: {
      type: Schema.Types.String,
      required: true,
    },
    username: {
      type: Schema.Types.String,
      required: true,
      unique: true,
    },
    email: {
      type: Schema.Types.String,
      required: true,
      unique: true,
    },
    password: {
      type: Schema.Types.String,
      required: true,
    },
    role: {
      type: Schema.Types.String,
      enum: ["user", "admin"],
      default: "user",
    },
    avatar: {
      type: Schema.Types.String,
      default: "user.jpg",
    },
    isActive: {
      type: Schema.Types.Boolean,
      default: false,
    },
    activationToken: {
      type: Schema.Types.String,
    },
  },
  {
    //Setiap ada penambahan data ke Schema User, akan otomatis menambahkan field tanggal
    timestamps: true,
  },
);

//Middleware: sebelum disimpan ke database, harus ada perubahan dulu di sisi password yang sudah terenkripsi
UserSchema.pre("save", function (next) {
  const user = this;
  user.password = encrypt(user.password);
  user.activationToken = encrypt(user.id);
  next();
});

UserSchema.post("save", async function (doc, next) {
  try {
    const user = doc;
    console.log("Send Email to", user.email);

    const contentMail = await renderMailHtml("registration-success.ejs", {
      username: user.username,
      fullname: user.fullname,
      email: user.email,
      createdAt: user.createdAt,
      activationLink: `${CLIENT_HOST}/auth/activation?code=${user.activationToken}`,
    });
    await sendMail({
      from: EMAIL_SMTP_USER,
      to: user.email,
      subject: "Aktivasi Akun Anda",
      html: contentMail,
    });
  } catch (error) {
    console.log(error);
  } finally {
    next();
  }
});

UserSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;

  return user;
};

//Jadi Schema ini yang menjadi struktur datanya yang nanti akan disimpan ke Mongodb, variabel UserModel ini akan menjadi jembatan dari controller untuk menyimpan data User ke database. Dari UserModel ini mengeluarkan beberapa function yang bisa digunakan untuk mengelola data user
const UserModel = mongoose.model("User", UserSchema);

export default UserModel;
