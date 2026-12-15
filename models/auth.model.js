
import { pool } from "../config/db.js";

const getUserByEmail = async (email) => {
  const query = `
    SELECT id, email, password_hash, google_sub
    FROM users
    WHERE LOWER(email) = LOWER($1);
  `;

  const { rows } = await pool.query(query, [email]);
  return rows[0];
};

const getUserByGoogleSub = async (googleSub) => {
  const query = `
    SELECT id, email, password_hash, google_sub
    FROM users
    WHERE google_sub = $1;
  `;

  const { rows } = await pool.query(query, [googleSub]);
  return rows[0];
};

const addUser = async ({ id, email, passwordHash }) => {
  const query = `
    INSERT INTO users (id, email, password_hash)
    VALUES ($1, $2, $3)
    RETURNING id, email, password_hash, google_sub;
  `;

  const { rows } = await pool.query(query, [
    id,
    email,
    passwordHash,
  ]);

  return rows[0];
};

const addGoogleUser = async ({ id, email, googleSub }) => {
  const query = `
    INSERT INTO users (id, email, google_sub)
    VALUES ($1, $2, $3)
    RETURNING id, email, password_hash, google_sub;
  `;

  const { rows } = await pool.query(query, [
    id,
    email,
    googleSub,
  ]);

  return rows[0];
};

const linkGoogleAccount = async (id, googleSub) => {
  const query = `
    UPDATE users
    SET google_sub = $2
    WHERE id = $1
      AND google_sub IS NULL
    RETURNING id, email, password_hash, google_sub;
  `;

  const { rows } = await pool.query(query, [id, googleSub]);
  return rows[0];
};

export const authModel = {
  getUserByEmail,
  getUserByGoogleSub,
  addUser,
  addGoogleUser,
  linkGoogleAccount,
};
