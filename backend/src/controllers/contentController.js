const Banner = require('../models/Banner');
const Testimonial = require('../models/Testimonial');
const Hotel = require('../models/Hotel');
const Room = require('../models/Room');

const BASE_URL = process.env.BACKEND_URL || 'http://localhost:5000';

// @desc    Get all active banners for homepage
// @route   GET /api/content/banners
// @access  Public
exports.getBanners = async (req, res, next) => {
  try {
    const banners = await Banner.find({
      isActive: true,
      startDate: { $lte: new Date() },
      $or: [{ endDate: null }, { endDate: { $gte: new Date() } }]
    })
      .sort({ priority: 1, startDate: -1 })
      .select('title description imageUrl ctaText ctaLink priority');

    res.status(200).json({
      success: true,
      count: banners.length,
      data: banners
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single banner
// @route   GET /api/content/banners/:id
// @access  Public
exports.getBanner = async (req, res, next) => {
  try {
    const banner = await Banner.findById(req.params.id).populate('createdBy', 'name email');

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    res.status(200).json({
      success: true,
      data: banner
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new banner
// @route   POST /api/content/banners
// @access  Private/Admin
exports.createBanner = async (req, res, next) => {
  try {
    req.body.createdBy = req.user.id;

    const banner = await Banner.create(req.body);

    res.status(201).json({
      success: true,
      data: banner
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update banner
// @route   PUT /api/content/banners/:id
// @access  Private/Admin
exports.updateBanner = async (req, res, next) => {
  try {
    let banner = await Banner.findById(req.params.id);

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    banner = await Banner.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: banner
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete banner
// @route   DELETE /api/content/banners/:id
// @access  Private/Admin
exports.deleteBanner = async (req, res, next) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all published testimonials
// @route   GET /api/content/testimonials
// @access  Public
exports.getTestimonials = async (req, res, next) => {
  try {
    const testimonials = await Testimonial.find({
      isPublished: true,
      isApproved: true
    })
      .populate('userId', 'name email profileImage')
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      count: testimonials.length,
      data: testimonials
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new testimonial (User only)
// @route   POST /api/content/testimonials
// @access  Private/User
exports.createTestimonial = async (req, res, next) => {
  try {
    const { bookingId, guestName, rating, title, comment } = req.body;

    if (!guestName || !rating || !title || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const testimonial = await Testimonial.create({
      userId: req.user.id,
      bookingId,
      guestName,
      guestPhoto: req.user.profileImage,
      rating,
      title,
      comment,
      isApproved: false,
      isPublished: false
    });

    res.status(201).json({
      success: true,
      message: 'Testimonial created successfully. Awaiting admin approval.',
      data: testimonial
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get hotel details
// @route   GET /api/content/hotel
// @access  Public
exports.getHotelDetails = async (req, res, next) => {
  try {
    const hotel = await Hotel.findOne().select('-__v');

    if (!hotel) {
      return res.status(404).json({
        success: false,
        message: 'Hotel details not found'
      });
    }

    res.status(200).json({
      success: true,
      data: hotel
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get featured rooms
// @route   GET /api/content/featured-rooms
// @access  Public
exports.getFeaturedRooms = async (req, res, next) => {
  try {
    const rooms = await Room.find({ isFeatured: true })
      .select('roomNumber roomType pricePerNight images description amenities')
      .limit(6);

    res.status(200).json({
      success: true,
      count: rooms.length,
      data: rooms
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};