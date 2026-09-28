import { Request, Response } from "express";
import * as Yup from "yup";
import UserModel from "../models/user.model";

//Deklarasi struktur data yang akan diterima dari request body
type Register = {
  fullname: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

const registerValidateSchema = Yup.object({
  fullname: Yup.string().required(),
  username: Yup.string().required(),
  email: Yup.string().email().required(),
  password: Yup.string().required(),
  confirmPassword: Yup.string()
    .required()
    .oneOf([Yup.ref("password"), ""], "Password not match"),
});

export default {
  async register(req: Request, res: Response) {
    //Deklarasi variabel untuk menampung data dari request body
    const { fullname, username, email, password, confirmPassword } =
      req.body as unknown as Register;

    //Setiap property yang didapatkan dari request body akan divalidasi oleh registerValidateSchema menggunakan Yup. registerValidateSchema akan mengembalikan nilai dengan tipe data promise, maka perlu ditambahkan await, dan pemanggilan await harus di dalam function async, jadi perlu ditambahkan async pada function register. Jika validasi gagal, maka akan mengembalikan error.

    //Untuk memastikan validasi proses promise berjalan dengan baik, harus dimasukkan ke dalam try catch, supaya kalo dapat kondisi resolve (benar) akan terjadi di block try, kalo validate yang salah akan dilempar ke catch, dan nanti keduanya akan merespon ke depan
    try {
      await registerValidateSchema.validate({
        fullname,
        username,
        email,
        password,
        confirmPassword,
      });

      const result = await UserModel.create({
        fullname,
        username,
        email,
        password,
      });

      res.status(200).json({
        message: "Registration Success!",
        data: result,
      });
    } catch (error) {
      const err = error as unknown as Error;
      res.status(400).json({
        message: err.message,
        data: null,
      });
    }
  },
};
