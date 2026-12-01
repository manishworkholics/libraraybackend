import express from "express";
import {
    adminLogin, 
    addExpense,
    getExpenses,
    deleteExpense,
    updateExpense,
    getAdminProfitDashboard,
    getAdminMonthlyProfitGraph,
    getBranches,
    createBranch,
    setBranchLogin,
    getOwnerBranchDashboard
} from "./admin.controller.js";
import adminAuth from "../../middlewares/adminAuth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";
import whatsAppPosterUpload from "../../middlewares/whatsAppPosterUpload.middleware.js";
import {
    getWhatsAppPosterSettings,
    getActiveWhatsAppPosterSettings,
    getWhatsAppPosterImage,
    uploadWhatsAppPoster,
    removeWhatsAppPoster
} from "./whatsAppPoster.controller.js";

const router = express.Router();

router.post("/login", adminLogin);

const parseWhatsAppPosterUpload = (req, res, next) => {
    whatsAppPosterUpload.single("poster")(req, res, (error) => {
        if (error) {
            return res.status(400).json({ message: error.message });
        }
        next();
    });
};

router.get("/whatsapp-poster", adminAuth, roleMiddleware("owner"), getWhatsAppPosterSettings);
router.get("/whatsapp-poster/active", adminAuth, getActiveWhatsAppPosterSettings);
router.get("/whatsapp-poster/image", adminAuth, getWhatsAppPosterImage);
router.post(
    "/whatsapp-poster",
    adminAuth,
    roleMiddleware("owner"),
    parseWhatsAppPosterUpload,
    uploadWhatsAppPoster
);
router.delete("/whatsapp-poster", adminAuth, roleMiddleware("owner"), removeWhatsAppPoster);

router.get("/branches", adminAuth, getBranches);
router.post("/branches", adminAuth, createBranch);
router.put("/branches/:branchId/login", adminAuth, setBranchLogin);
router.get("/owner-dashboard", adminAuth, getOwnerBranchDashboard);

router.post("/expenses", adminAuth, addExpense);
router.get("/expenses", adminAuth, getExpenses);
router.delete("/expenses/:id", adminAuth, deleteExpense);
router.put("/expenses/:id", adminAuth, updateExpense);

router.get("/profit-dashboard", adminAuth, getAdminProfitDashboard);
router.get("/profit-graph", adminAuth, getAdminMonthlyProfitGraph);

export default router;
