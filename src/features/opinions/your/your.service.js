import { validationResult } from "express-validator";
import prisma from "../../../database/prisma/client.js";
import {
  getBaseSearchQuery,
  getSelectedDatesMongoQuery,
} from "../../../core/utils/helper.js";

export const getAllYourOpinions = async (req, res) => {
  try {
    const { id } = req.params;

    if (id) {
      const question = await prisma.one_source_questions.findUnique({
        where: { id: Number(id) },
        include: { options: true },
      });

      return res.status(200).json({
        success: true,
        data: { question },
      });
    }

    const { pagination, where, orderBy } = getBaseSearchQuery(
      req,
      ["question_title"],
      {
        user_id: req.owner.authId,
      }
    );

    // Fetch questions with userAnswers
    const questions = await prisma.one_source_questions.findMany({
      where,
      include: {
        one_source_user_answers: {
          select: { question_id: true, user_id: true },
        },
      },
      orderBy: { created_at: "desc" },
      ...pagination,
    });

    const questionsWithUserCount = await Promise.all(
      questions.map(async (question) => {
        const userIds = question.one_source_user_answers.map(
          (ua) => ua.user_id
        );

        const validUserCount = await getValidUserCount(userIds);

        return {
          ...question,
          user_answer_count: validUserCount,
          one_source_user_answers: undefined,
        };
      })
    );

    return {
      questions: questionsWithUserCount,
      pagination,
      filter: await getFilters(),
    };
  } catch (e) {
    console.log(e, "e");

    return {
      success: false,
      message: `An unexpected error occurred: ${e.message}`,
    };
  }
};

const getValidUserCount = async (userIds) => {
  if (!userIds || userIds.length === 0) return 0;

  const users = await prisma.users.findMany({
    where: { id: { in: userIds } },
    select: { id: true },
  });

  const validIds = users.map((u) => u.id);

  return userIds.filter((id) => validIds.includes(id)).length;
};

export const createOrUpdateYourOpinion = async (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return {
      status: 422,
      data: {
        success: false,
        message: "Validation errors",
        errors: errors.array(),
      },
    };
  }

  const { question_title, question_type, option } = req.body;
  const id = req.params.id ? parseInt(req.params.id, 10) : null;
  // const userId = req.body.frontendId || req.user?.id || 0;
  const userId = req.owner.authId;

  const result = await prisma.$transaction(async (tx) => {
    let question;

    if (id) {
      question = await tx.one_source_questions.findUnique({ where: { id } });
      if (!question) {
        throw new Error("QUESTION_NOT_FOUND");
      }
    }

    question = await tx.one_source_questions.upsert({
      where: { id: id || 0 },
      update: { question_title, question_type, user_id: userId },
      create: { question_title, question_type, user_id: userId },
    });

    let optionIds = [];

    if (question_type !== "input" && option?.length) {
      for (const opt of option) {
        const savedOption = await tx.one_source_answers.upsert({
          where: { id: opt.id || 0 },
          update: {
            question_option: opt.question_option,
            user_id: userId,
            question_id: question.id,
          },
          create: {
            question_option: opt.question_option,
            user_id: userId,
            question_id: question.id,
          },
        });
        optionIds.push(savedOption.id);
      }
      await tx.one_source_answers.updateMany({
        where: {
          question_id: question.id,
          id: { notIn: optionIds },
          deleted_at: null,
        },
        data: {
          deleted_at: new Date(),
        },
      });
    }

    const localresult = await tx.one_source_questions.findUnique({
      where: { id: question.id },
      include: {
        options: {
          where: { deleted_at: null },
        },
      },
    });

    return localresult;
  });
  return {
    status: id ? 200 : 201,
    data: {
      success: true,
      message: id
        ? "Question updated successfully."
        : "Question created successfully.",
      data: result,
    },
  };
};

export const destroyQuestion = async (req) => {
  const id = parseInt(req.params.id, 10);

  const question = await prisma.one_source_questions.findUnique({
    where: { id },
  });

  if (!question) {
    return {
      status: 404,
      data: { success: false, message: "Question not found." },
    };
  }

  // Soft delete options
  await prisma.one_source_answers.updateMany({
    where: { question_id: id, deleted_at: null },
    data: { deleted_at: new Date() },
  });

  // Soft delete user answers
  await prisma.one_source_user_answers.updateMany({
    where: { question_id: id, deleted_at: null },
    data: { deleted_at: new Date() },
  });

  // Soft delete question itself
  await prisma.one_source_questions.update({
    where: { id },
    data: { deleted_at: new Date() },
  });

  return {
    status: 200,
    data: { success: true, message: "Question deleted successfully." },
  };
};

export const getFilters = async (req) => {
  try {
    const filters = await prisma.one_source_questions.findMany({
      distinct: ["question_type"],
      select: { question_type: true },
      where: {
        deleted_at: null, // optional if you're using soft deletes
      },
    });

    const types = filters.map((item) => item.question_type);

    const typeLabels = {
      checkbox: "Multiple choices",
      radio: "Single choice",
      text: "Free text",
    };

    const mappedFilters = types.map((type) => typeLabels[type] || type);
    console.log(mappedFilters);

    return {
      "Question type": mappedFilters,
    };
  } catch (error) {
    console.log(error);

    return {
      "Question type": mappedFilters,
    };
  }
};
