import { withActivityTransaction } from '../db/queries/activityQueries.js';
import { AppError } from '../utils/http.js';
import { listProjects, findProjectById, insertProject, updateProject, deleteDraftProject } from '../db/queries/projectQueries.js';

async function getPage({ page, limit, search, category, status }, admin, published) {
  const { projects, total } = await listProjects({ search, category, status, admin, published,
    limit, offset: (page - 1) * limit });
  return { projects, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}

export function getPublicProjects(filters) {
  return getPage(filters, false, true);
}

export function getAdminProjects(filters) {
  const published = filters.publication === undefined ? null : filters.publication === 'published';
  return getPage(filters, true, published);
}

export async function getProject(id, admin = false) {
  const project = await findProjectById(id, admin);
  if (!project) throw new AppError(404, 'Project not found');
  return project;
}

export function addProject(input, actorId) {
  return withActivityTransaction(actorId, db => insertProject(input, db), 'admin');
}

export async function editProject(id, input, actorId) {
  let project;
  try {
    project = await withActivityTransaction(actorId, db => updateProject(id, input, db), 'admin');
  } catch (error) {
    if (error.code === '23514' && error.constraint === 'projects_dates_valid') {
      throw new AppError(400, 'Completion date cannot precede start date');
    }
    throw error;
  }
  if (!project) throw new AppError(404, 'Project not found');
  return project;
}

export async function removeProject(id, actorId) {
  const deleted = await withActivityTransaction(actorId, db => deleteDraftProject(id, db), 'admin');
  if (deleted) return deleted;
  if (await findProjectById(id, true)) {
    throw new AppError(409, 'Unpublish the project before deleting it');
  }
  throw new AppError(404, 'Project not found');
}