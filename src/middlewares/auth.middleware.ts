import { NextFunction, Request, Response } from "express";
import { getUserData, UserToken } from "../utils/jwt";

//Untuk memodifikasi argumen request data
export interface UserRequest extends Request {
  user?: UserToken;
}

export default (req: Request, res: Response, next: NextFunction) => {
  //Menggunakan middleware untuk memecah datanya
  const authorization = req.headers?.authorization;

  if (!authorization) {
    return res.status(403).json({
      message: "Unauthorized",
      data: null,
    });
  }

  //String bisa dipecah menggunakan function split supaya menjadi array
  const [prefix, token] = authorization.split(" ");

  //Cek apakah prefix sesuai dengan bearer
  if (!(prefix === "Bearer" && token)) {
    return res.status(403).json({
      message: "Unauthorized",
      data: null,
    });
  }

  //Ambil data user
  const user = getUserData(token);

  if (!user) {
    return res.status(403).json({
      message: "Unauthorized",
      data: null,
    });
  }

  //Casting argumen request
  (req as UserRequest).user = user;
  //Akan lanjut ke function controller yang didefinisikan di routing
  next();
};
