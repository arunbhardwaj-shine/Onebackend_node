// src/models/user.js
import prisma from '../prisma/client.js';

export const getUserById = async (id) => {
  return await prisma.users.findUnique({
    where: { id },
  });
};

export const getAllUsers = async () => {
  return await prisma.user.findMany();
};

export const createUser = async (data) => {
  return await prisma.user.create({ data });
};
