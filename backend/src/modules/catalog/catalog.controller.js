import mongoose from 'mongoose';
import { Category } from './category.model.js';
import { Service } from './service.model.js';
import { Package } from '../vendors/package.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.status(200).json(new ApiResponse(200, categories, 'Categories retrieved'));
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.validated.params.id, isActive: true });
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  res.status(200).json(new ApiResponse(200, category, 'Category retrieved'));
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.validated.body);
  res.status(201).json(new ApiResponse(201, category, 'Category created'));
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.validated.params.id,
    { $set: req.validated.body },
    { new: true, runValidators: true }
  );
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  res.status(200).json(new ApiResponse(200, category, 'Category updated'));
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const categoryId = req.validated.params.id;
  const hasServices = await Service.exists({ categoryId });
  if (hasServices) {
    throw new ApiError(409, 'Category cannot be deleted while services use it');
  }
  const category = await Category.findByIdAndDelete(categoryId);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  res.status(200).json(new ApiResponse(200, category, 'Category deleted'));
});

export const listServices = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.categoryId) {
    if (!mongoose.isValidObjectId(req.query.categoryId)) {
      throw new ApiError(400, 'Invalid categoryId');
    }
    filter.categoryId = req.query.categoryId;
  }
  if (req.query.eventType) {
    filter.eventTypes = req.query.eventType;
  }

  const services = await Service.find(filter)
    .populate({ path: 'categoryId', match: { isActive: true }, select: 'name slug' })
    .sort({ name: 1 });
  res.status(200).json(
    new ApiResponse(200, services.filter((service) => service.categoryId), 'Services retrieved')
  );
});

export const getService = asyncHandler(async (req, res) => {
  const service = await Service.findOne({
    _id: req.validated.params.id,
    isActive: true
  }).populate({ path: 'categoryId', match: { isActive: true }, select: 'name slug' });

  if (!service || !service.categoryId) {
    throw new ApiError(404, 'Service not found');
  }
  res.status(200).json(new ApiResponse(200, service, 'Service retrieved'));
});

export const createService = asyncHandler(async (req, res) => {
  const { categoryId, ...serviceData } = req.validated.body;
  const category = await Category.findOne({ _id: categoryId, isActive: true });
  if (!category) {
    throw new ApiError(400, 'An active category is required');
  }
  const service = await Service.create({ ...serviceData, categoryId });
  res.status(201).json(new ApiResponse(201, service, 'Service created'));
});

export const updateService = asyncHandler(async (req, res) => {
  const { categoryId, ...serviceData } = req.validated.body;
  if (categoryId) {
    const category = await Category.findOne({ _id: categoryId, isActive: true });
    if (!category) {
      throw new ApiError(400, 'An active category is required');
    }
  }
  const service = await Service.findByIdAndUpdate(
    req.validated.params.id,
    { $set: { ...serviceData, ...(categoryId ? { categoryId } : {}) } },
    { new: true, runValidators: true }
  );
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }
  res.status(200).json(new ApiResponse(200, service, 'Service updated'));
});

export const deleteService = asyncHandler(async (req, res) => {
  const serviceId = req.validated.params.id;
  const hasPackages = await Package.exists({ serviceId });
  if (hasPackages) {
    throw new ApiError(409, 'Service cannot be deleted while vendor packages use it');
  }
  const service = await Service.findByIdAndDelete(serviceId);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }
  res.status(200).json(new ApiResponse(200, service, 'Service deleted'));
});
