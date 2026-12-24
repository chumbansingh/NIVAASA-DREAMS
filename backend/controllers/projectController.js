import { success } from '../utils/http.js';
import * as projects from '../services/projectService.js';

export async function getProjects(req, res) {
  return success(res, await projects.getPublicProjects(req.validated.query), 'Projects retrieved');
}
export async function getAllProjectsAdmin(req, res) {
  return success(res, await projects.getAdminProjects(req.validated.query), 'Projects retrieved');
}
export async function getProjectById(req, res) {
  return success(res, await projects.getProject(req.validated.params.id), 'Project retrieved');
}
export async function getAdminProjectById(req, res) {
  return success(res, await projects.getProject(req.validated.params.id, true), 'Project retrieved');
}
export async function createProject(req, res) {
  return success(res, await projects.addProject(req.validated.body, req.user.id), 'Project created', 201);
}
export async function updateProject(req, res) {
  return success(res, await projects.editProject(req.validated.params.id, req.validated.body, req.user.id), 'Project updated');
}
export async function deleteProject(req, res) {
  return success(res, await projects.removeProject(req.validated.params.id, req.user.id), 'Project deleted');
}