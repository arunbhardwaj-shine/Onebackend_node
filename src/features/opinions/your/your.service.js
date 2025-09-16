import { validationResult } from "express-validator";
import prisma from "../../../database/prisma/client.js";
import {
  getBaseSearchQuery,
  getSelectedDatesMongoQuery,
} from "../../../core/utils/helper.js";
import {
  getFormattedDate,
  getUploadedAt,
} from "../../../core/utils/datetime.js";

export const getYourOpinionById = (id) =>
  prisma.one_source_questions.findUnique({
    where: { id: Number(id) },
    include: { options: true },
  });

export const getAllYourOpinions = async (req) => {
 
    const { pagination, where, meta } = getBaseSearchQuery(
      req,
      ["question_title"],
      { user_id: req.owner.authId }
    );

    console.log( pagination, where, meta );
    
    const [liveQuestions, nonLiveQuestions, total] = await Promise.all([
      prisma.one_source_questions.findMany({
        where: { ...where, live_status: 1 },
        include: {
          one_source_user_answers: {
            select: { question_id: true, user_id: true },
          },
        },
        orderBy: { created_at: "desc" },
      }),
      prisma.one_source_questions.findMany({
        where: { ...where, NOT: { live_status: 1 } },
        include: {
          one_source_user_answers: {
            select: { question_id: true, user_id: true },
          },
        },
        orderBy: { created_at: "desc" },
        ...pagination,
      }),
      prisma.one_source_questions.count({ where }),
    ]);

    const questionsRaw = [...liveQuestions, ...nonLiveQuestions];

    const questionsWithUserCount = await Promise.all(
      questionsRaw.map(async (question) => {
        const userIds = question.one_source_user_answers.map((ua) => ua.user_id);
        const validUserCount = await getValidUserCount(userIds);

        return {
          ...question,
          user_answer_count: validUserCount,
          one_source_user_answers: undefined,
          formatted_date: getFormattedDate(question.created_at),
          uploaded_at: getUploadedAt(question.created_at),
          created_at: new Date(question.created_at).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          }),
        };
      })
    );

    return {
      questions: questionsWithUserCount,
      pagination: {
        current_page: meta.page,
        per_page: meta.perPage,
        total,
        last_page: Math.ceil(total / meta.perPage),
      },
      filter: await getFilters(),
    };
 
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

    const localResult = await tx.one_source_questions.findUnique({
      where: { id: question.id },
      include: {
        options: {
          where: { deleted_at: null },
        },
      },
    });

    return localResult;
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
    });

    const types = filters.map((item) => item.question_type);

    const typeLabels = {
      checkbox: "Multiple choices",
      radio: "Single choice",
      text: "Free text",
    };

    const mappedFilters = types.map((type) => typeLabels[type] || type);

    return {
      // "Question type": mappedFilters,
      "Question type": Object.keys(typeLabels),
    };
  } catch (error) {
    console.log(error);

    return {
      "Question type": mappedFilters,
    };
  }
};
