import { Types } from "mongoose";
import { User } from "../models/user.model";
import jwt from "jsonwebtoken";
import { SECRET } from "./env";

export interface UserToken extends Omit<
  User,
  | "password"
  | "activationToken"
  | "isActive"
  | "email"
  | "fullname"
  | "avatar"
  | "username"
> {
  id?: Types.ObjectId;
}

//Digunakan saat login berhasil, data user akan dibuat sebagai token
export const generateToken = (user: UserToken): string => {
  const token = jwt.sign(user, SECRET, {
    expiresIn: "1h",
  });
  return token;
};

//Digunakan untuk mengambil data user siapa yang mengakses endpoint tersebut
export const getUserData = (token: string) => {
    const user = jwt.verify(token, SECRET) as UserToken;
    return user;
};
