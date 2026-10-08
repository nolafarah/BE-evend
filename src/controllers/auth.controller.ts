import { Request, Response } from "express";
import * as Yup from "yup";
import UserModel from "../models/user.model";
import { encrypt } from "../utils/encryption";
import { generateToken } from "../utils/jwt";
import { UserRequest } from "../middlewares/auth.middleware";

//Deklarasi struktur data yang akan diterima dari request body
type Register = {
  fullname: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type Login = {
  identifier: string;
  password: string;
};

const registerValidateSchema = Yup.object({
  fullname: Yup.string().required(),
  username: Yup.string().required(),
  email: Yup.string().email().required(),
  password: Yup.string()
    .required()
    .min(6, "Password must be at least 6 characters")
    .test(
      "at-least-one-uppercase-letter",
      "Contains at least one uppercase letter",
      (value) => {
        if (!value) return false;
        const regex = /^(?=.*[A-Z])/;
        return regex.test(value);
      },
    )
    .test("at-least-one-number", "Contains at least one number", (value) => {
      if (!value) return false;
      const regex = /^(?=.*\d)/;
      return regex.test(value);
    }),
  confirmPassword: Yup.string()
    .required()
    .oneOf([Yup.ref("password"), ""], "Password not match"),
});

export default {
  async register(req: Request, res: Response) {
    /**
     #swagger.tags = ["Auth"]
     */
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
  async login(req: Request, res: Response) {
    /**
     #swagger.tags = ["Auth"]
     #swagger.requestBody = {
      required: true,
      schema: {$ref: "#/components/schemas/LoginRequest"}
     }
    */
    const { identifier, password } = req.body as unknown as Login;
    try {
      //Ambil data user berdasarkan "identifier" => email, username
      const userByIdentifier = await UserModel.findOne({
        $or: [
          {
            email: identifier,
          },
          {
            username: identifier,
          },
        ],
        isActive: true,
      });

      if (!userByIdentifier) {
        return res.status(403).json({
          message: "User not found",
          data: null,
        });
      }

      //Validasi password terenkripsi yang dimasukkan ke dalam endpoint sama dengan yang masuk ke database
      const validatePassword: boolean =
        encrypt(password) === userByIdentifier.password;

      if (!validatePassword) {
        return res.status(403).json({
          message: "User not found",
          data: null,
        });
      }

      const token = generateToken({
        id: userByIdentifier._id,
        role: userByIdentifier.role,
      });

      res.status(200).json({
        message: "Login Success!",
        data: token,
      });
    } catch (error) {
      const err = error as unknown as Error;
      res.status(400).json({
        message: err.message,
        data: null,
      });
    }
  },

  async me(req: UserRequest, res: Response) {
    /**
     #swagger.tags = ["Auth"]
     #swagger.security = [{
        "bearerAuth": []
      }]
     */
    try {
      const user = req.user;
      const result = await UserModel.findById(user?.id);

      res.status(200).json({
        message: "Success get user profile!",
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

  async activation(req: Request, res: Response) {
    /**
     #swagger.tags = ['Auth']
     #swagger.requestBody = {
      required: true,
      schema: {$ref: '#/components/schemas/ActivationRequest'}
     }
     */
    try {
      const { code } = req.body as { code: string };

      const user = await UserModel.findOneAndUpdate(
        {
          activationToken: code,
        },
        {
          isActive: true,
        },
        {
          new: true,
        },
      );
      res.status(200).json({
        message: "User Successfully Activated.",
        data: user,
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
