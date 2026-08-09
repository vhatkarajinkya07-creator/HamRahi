const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email :{
		type : String,
		required : true,
		unique : true,
		lowercase : true
	},
	password: {
		type: String,
		required: function () {
			return !this.googleId; 
		},
	},
	name :{
		type : String,
		default : ""
	},

	isVerified :{
		type : Boolean,
		default : false
	},
	isAdmin: {
		type: Boolean,
		default: false
	},
	isBanned: {
		type: Boolean,
		default: false
	},
	verificationToken : {
		type : String,
		default : ""
	},
	verificationTokenExpires: {
    	type: Date
	},
	registrationSession: {
		type: String,
		default: null
	},
	googleId: {
		type: String,
		unique: true,
		sparse: true, 
		},

	provider: {
		type: String,
		enum: ["local", "google"],
		default: "local"
	},
	wishlist: {
		type: [String],
		default: []
	},

	// Public Profile & Community fields
	username: {
		type: String,
		unique: true,
		sparse: true,
		trim: true,
		lowercase: true
	},
	lastUsernameChange: {
		type: Date,
		default: null
	},
	bio: {
		type: String,
		default: "",
		maxLength: 300
	},
	profilePicture: {
		url: { type: String, default: "" },
		publicId: { type: String, default: "" }
	},
	coverPhoto: {
		url: { type: String, default: "" },
		publicId: { type: String, default: "" }
	},
	location: {
		type: String,
		default: ""
	},
	country: {
		type: String,
		default: ""
	},
	travelLevel: {
		type: String,
		enum: ["Explorer", "Globetrotter", "Nomad", "Voyager", "Trailblazer"],
		default: "Explorer"
	},
	languages: {
		type: [String],
		default: []
	},
	socialLinks: {
		instagram: { type: String, default: "" },
		twitter: { type: String, default: "" },
		website: { type: String, default: "" }
	},
	isProfilePublic: {
		type: Boolean,
		default: true
	},

	// Future-proofing social interaction fields
	followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
	following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
	connections: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
	blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
	friendRequests: [{
		from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
		status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
		createdAt: { type: Date, default: Date.now }
	}]
}, { timestamps: true });

userSchema.index({ name: 'text', country: 'text', location: 'text' });

const User = mongoose.model('User', userSchema);

module.exports = User;