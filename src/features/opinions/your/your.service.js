import { validationResult } from "express-validator";
import prisma from "../../../database/prisma/client.js";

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
    // Fetch distinct question types from the database
    const filters = await prisma.one_source_questions.findMany({
      distinct: ['question_type'],
      select: { question_type: true },
    });

    // Extract question_type values into an array
    const types = filters.map(item => item.question_type);

    // Map DB values to labels (optional)
    const typeLabels = {
      checkbox: 'Multiple choices',
      radio: 'Single choice',
      text: 'Free text',
    };

    // If you want labels instead of raw DB values, uncomment below:
    const mappedFilters = types.map(type => typeLabels[type] || type);

    return {
      status: 200,
      data : {'Question type': mappedFilters},
    };
 
}

