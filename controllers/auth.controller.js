
import "dotenv/config";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { nanoid } from "nanoid";
import { authModel } from "../models/auth.model.js";
import { isValidEmail } from "../utils/validators/email.validate.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const createToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

const login = async (req, res) => {
  try {
    const { email = "", password = "" } = req.body;

    if (!email.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({ error: "Invalid email" });
    }

    const user = await authModel.getUserByEmail(normalizedEmail);

    if (!user || !user.password_hash) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = createToken(user);

    return res.json({
      id: user.id,
      email: user.email,
      token,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

const register = async (req, res) => {
  try {
    const { email = "", password = "" } = req.body;

    if (!email.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({ error: "Invalid email" });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters",
      });
    }

    const existingUser = await authModel.getUserByEmail(normalizedEmail);

    if (existingUser) {
      return res.status(409).json({ error: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await authModel.addUser({
      id: nanoid(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = createToken(newUser);

    return res.status(201).json({
      id: newUser.id,
      email: newUser.email,
      token,
    });
  } catch (error) {
    console.error("Register error:", error);

    if (error.code === "23505") {
      return res.status(409).json({ error: "User already exists" });
    }

    return res.status(500).json({ error: "Server error" });
  }
};

const loginGoogle = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ error: "Google credential is required" });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({ error: "Invalid Google account" });
    }

    const email = payload.email.toLowerCase();
    let user = await authModel.getUserByGoogleSub(payload.sub);

    if (!user) {
      const existingUser = await authModel.getUserByEmail(email);

      if (existingUser) {
        user = await authModel.linkGoogleAccount(existingUser.id, payload.sub);

        if (!user) {
          return res.status(409).json({
            error: "Google account could not be linked",
          });
        }
      } else {
        user = await authModel.addGoogleUser({
          id: nanoid(),
          email,
          googleSub: payload.sub,
        });
      }
    }

    const token = createToken(user);

    return res.json({
      id: user.id,
      email: user.email,
      token,
    });
  } catch (error) {
    console.error("Google login error:", error);

    if (error.code === "23505") {
      return res.status(409).json({ error: "Account already exists" });
    }

    return res.status(401).json({ error: "Google authentication failed" });
  }
};

const me = async (req, res) => {
  try {
    const user = await authModel.getUserByEmail(req.user.email);

    if (!user || user.id !== req.user.id) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({
      id: user.id,
      email: user.email,
    });
  } catch (error) {
    console.error("Profile error:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

export const authController = {
  login,
  register,
  loginGoogle,
  me,
};
