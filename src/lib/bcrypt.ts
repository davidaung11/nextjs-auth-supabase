import bcrypt from "bcryptjs";

// Promise-based helpers around bcryptjs callbacks
export function hashPassword(plain: string, rounds = 12): Promise<string> {
  return new Promise((resolve, reject) => {
    bcrypt.genSalt(rounds, (err, salt) => {
      if (err) return reject(err);
      bcrypt.hash(plain, salt, (err2, hash) => {
        if (err2) return reject(err2);
        resolve(hash);
      });
    });
  });
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    bcrypt.compare(plain, hash, (err, same) => {
      if (err) return reject(err);
      resolve(same);
    });
  });
}
