import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import "./PatientAppointmentBooking.css";
import {
  getAppointment,
  createBooking,
  getAppointmentsByPatientId,
  getInvoiceStatus,
  getSepayConfig,
} from "../../services/appointmentService";
import { addLocalNotification } from "../../services/notificationService";
import { getDepartments, getDoctorsByDepartment } from "../../services/doctorService";
import {
  CalendarIcon,
  ClockIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  LogoCrossIcon,
  EyeIcon,
  PlusIcon,
  RecordsIcon,
  UserPatientIcon,
  DownloadIcon,
  SearchIcon,
} from "../../components/icons/HospitalIcons";

export default function PatientAppointmentBooking({ user = null }) {
  // Helper: Lấy thông tin User đang đăng nhập từ prop user hoặc localStorage ("aura_user_session")
  const getLoggedInUserInfo = () => {
    let sessionUser = user;
    if (!sessionUser || (!sessionUser.fullName && !sessionUser.email)) {
      try {
        const saved = localStorage.getItem("aura_user_session");
        if (saved) {
          const parsed = JSON.parse(saved);
          sessionUser = { ...parsed, ...sessionUser };
        }
      } catch (e) {
        // ignore
      }
    }
    const rawFullName =
      sessionUser?.fullName ||
      sessionUser?.full_name ||
      sessionUser?.username ||
      "";
    const email = sessionUser?.email || "";
    const phone =
      sessionUser?.phone || sessionUser?.phoneNumber || "0901234567";

    const fullName = rawFullName
      .replace(/^(bn\.\s*|bệnh nhân\s*)/i, "")
      .trim();

    return {
      fullName: fullName || "Bệnh nhân AuraHealth",
      email: email.trim() || "benhnhan@aurahealth.vn",
      phone: phone.trim() || "0901234567",
    };
  };

  // Appointments list state
  const [appointments, setAppointments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  // UI Filter, Search & View Mode state (Thiết kế lại lịch khám VIP)
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "table"
  const [selectedApt, setSelectedApt] = useState(null); // Cho modal Phiếu Khám Điện Tử VIP

  // Departments & Doctors state
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  // Modal open state
  const [isModalOpen, setIsModalOpen] = useState(false);

  // States for Sepay payment integration
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState("PENDING"); // "PENDING" | "PAID"
  const [sepayConfig, setSepayConfig] = useState({ account: '', bank: 'MB', accountName: 'PHONG KHAM HMS' });
  const [showPaymentSuccessModal, setShowPaymentSuccessModal] = useState(false);

  useEffect(() => {
    
    if (!showPaymentModal || !paymentData?.invoiceCode) {
      return undefined;
    }

    const interval = setInterval(async () => {
      try {
        const res = await getInvoiceStatus(paymentData.invoiceCode);
        const status = res?.status || res?.data?.status;
        if (status === "PAID" || status === "SUCCESS") {
          clearInterval(interval);
          setPaymentStatus("PAID");
          setShowPaymentModal(false);
          setShowPaymentSuccessModal(true);
          fetchAppointmentsList();

          addLocalNotification({
            title: "💰 Thanh toán phí khám VIP thành công!",
            message: `Hóa đơn ${paymentData.invoiceCode} (${Number(paymentData.amount).toLocaleString("vi-VN")} VNĐ) đã được xác nhận tự động từ SePay.`,
            role: "patient",
            type: "PAYMENT_SUCCESS",
          });

          addLocalNotification({
            title: "💰 Bệnh nhân đã hoàn tất thanh toán!",
            message: `BN. ${paymentData.patientName} vừa thanh toán ${Number(paymentData.amount).toLocaleString("vi-VN")} VNĐ cho hóa đơn ${paymentData.invoiceCode}. Lịch hẹn đã xác nhận.`,
            role: "doctor",
            type: "PAYMENT_SUCCESS",
          });
        }
      } catch (err) {
        // Ignore polling errors
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [showPaymentModal, paymentData]);

  useEffect(() => {
    if (!showPaymentModal && !showPaymentSuccessModal) {
      return undefined;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [showPaymentModal, showPaymentSuccessModal]);
  // Form state matching exact JSON API - Sử dụng thông tin của User đang đăng nhập
  const [formData, setFormData] = useState(() => {
    const info = getLoggedInUserInfo();
    const today = new Date();
    today.setDate(today.getDate() + 1);
    const defaultDate = today.toISOString().split("T")[0];
    return {
      fullName: info.fullName,
      email: info.email,
      phone: info.phone,
      departmentId: "",
      doctorId: "",
      appointmentDate: defaultDate,
      appointmentTime: "08:30",
      reason: "Khám tổng quát định kỳ",
    };
  });

  // Tự động đồng bộ đúng tên, email và số điện thoại của user đang đăng nhập vào form khi mở Modal
  useEffect(() => {
    if (isModalOpen) {
      const info = getLoggedInUserInfo();
      setFormData((prev) => ({
        ...prev,
        fullName: info.fullName || prev.fullName,
        email: info.email || prev.email,
        phone: info.phone || prev.phone,
      }));
    }
  }, [isModalOpen, user]);

  // Submission & Alert state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showJsonPreview, setShowJsonPreview] = useState(true);

  // 1. Fetch appointments, departments & Sepay config on initial load
  useEffect(() => {
    fetchAppointmentsList();
    fetchDepartmentsList();
    fetchSepayConfig();
  }, []);

  const fetchSepayConfig = async () => {
    try {
      const config = await getSepayConfig();
      if (config && config.account) {
        setSepayConfig(config);
      }
    } catch (err) {
      console.error("Lỗi khi tải cấu hình Sepay:", err);
    }
  };

  const fetchAppointmentsList = async () => {
    setLoadingList(true);
    try {
      const userSession = (() => {
        try {
          const saved = localStorage.getItem("aura_user_session");
          return saved ? JSON.parse(saved) : {};
        } catch (e) {
          return {};
        }
      })();

      // Gọi endpoint /appointment/patient/:patientId do backend thiết kế
      const patientId =
        userSession.id ||
        userSession.patient_id ||
        userSession.user_id ||
        userSession.patient_code ||
        userSession.username ||
        userSession.email ||
        "1";

      const res = await getAppointmentsByPatientId(patientId);
      let list = Array.isArray(res) ? res : res?.data || [];

      setAppointments(list);
    } catch (err) {
      console.error("Lỗi khi tải danh sách Lịch khám từ /appointment/patient/:patientId:", err);
      // Sample fallback list để UI luôn sang trọng khi test offline
      setAppointments([
        {
          id: "101",
          patient_name: getLoggedInUserInfo().fullName,
          doctor_name: "BS. CK2 Trần Hoàng Nam",
          department_name: "Khoa Nội Tổng hợp",
          appointment_date: "2026-08-01",
          appointment_time: "08:30:00",
          reason: "Đau đầu, chóng mặt 3 ngày nay",
          status: "PENDING",
        },
        {
          id: "102",
          patient_name: getLoggedInUserInfo().fullName,
          doctor_name: "BS. Lê Diệu Linh",
          department_name: "Khoa Tim mạch",
          appointment_date: "2026-07-28",
          appointment_time: "14:00:00",
          reason: "Khám chuyên sâu MRI định kỳ",
          status: "CONFIRMED",
        },
      ]);
    } finally {
      setLoadingList(false);
    }
  };

  // Helper cho bộ lọc Trạng thái và Tìm kiếm
  const filterAppointments = () => {
    return appointments.filter((apt) => {
      // 1. Filter theo Status
      if (statusFilter !== "ALL" && apt.status !== statusFilter) {
        return false;
      }
      // 2. Filter theo từ khóa Tìm kiếm
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const docName = String(apt.doctor_name || "").toLowerCase();
        const depName = String(apt.department_name || "").toLowerCase();
        const reason = String(apt.reason || "").toLowerCase();
        const code = String(apt.id ? `APT-${apt.id}` : "").toLowerCase();
        if (
          !docName.includes(q) &&
          !depName.includes(q) &&
          !reason.includes(q) &&
          !code.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  };

  const filteredAppointments = filterAppointments();

  const countByStatus = (status) => {
    if (status === "ALL") return appointments.length;
    return appointments.filter((a) => a.status === status).length;
  };

  const renderStatusPill = (status) => {
    switch (status) {
      case "CONFIRMED":
        return (
          <span className="status-pill status-pill-confirmed">
            <span className="pulse-dot confirmed-dot"></span>
            Đã xác nhận
          </span>
        );
      case "COMPLETED":
        return (
          <span className="status-pill status-pill-completed">
            <span className="pulse-dot completed-dot"></span>
            Đã hoàn thành
          </span>
        );
      case "CANCELLED":
        return (
          <span className="status-pill status-pill-cancelled">
            <span className="pulse-dot cancelled-dot"></span>
            Đã hủy
          </span>
        );
      case "PENDING":
      default:
        return (
          <span className="status-pill status-pill-pending">
            <span className="pulse-dot pending-dot"></span>
            Chờ xác nhận
          </span>
        );
    }
  };

  const fetchDepartmentsList = async () => {
    try {
      const res = await getDepartments();
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list.length > 0) {
        setDepartments(list);
      } else {
        // Fallback demo departments if database is empty
        setDepartments([
          { id: "1", name: "Khoa Nội Tổng hợp" },
          { id: "2", name: "Khoa Cấp cứu & Hồi sức ICU" },
          { id: "3", name: "Khoa Tim mạch & Ngoại khoa" },
          { id: "4", name: "Trung tâm Chẩn đoán Hình ảnh MRI" },
        ]);
      }
    } catch (err) {
      console.error("Lỗi khi tải Khoa:", err);
      setDepartments([
        { id: "1", name: "Khoa Nội Tổng hợp" },
        { id: "2", name: "Khoa Cấp cứu & Hồi sức ICU" },
        { id: "3", name: "Khoa Tim mạch & Ngoại khoa" },
        { id: "4", name: "Trung tâm Chẩn đoán Hình ảnh MRI" },
      ]);
    }
  };

  // 2. Automatically fetch Doctors from Database whenever Department changes
  useEffect(() => {
    if (!formData.departmentId) {
      setDoctors([]);
      setFormData((prev) => ({ ...prev, doctorId: "" }));
      return;
    }

    let isMounted = true;
    const loadDoctorsForDept = async () => {
      setLoadingDoctors(true);
      setFormData((prev) => ({ ...prev, doctorId: "" }));
      try {
        const res = await getDoctorsByDepartment(formData.departmentId);
        const docs = Array.isArray(res) ? res : res?.data || [];
        if (isMounted) {
          if (docs.length > 0) {
            setDoctors(docs);
            // Select first doctor by default if available
            setFormData((prev) => ({ ...prev, doctorId: String(docs[0].id) }));
          } else {
            // Fallback sample doctor for testing if no doctors in that dept
            const fallbackDoc = [
              {
                id: formData.departmentId,
                full_name: `BS. CK1 Nguyễn Văn Chuyên (Khoa #${formData.departmentId})`,
                specialization: "Bác sĩ điều trị",
              },
            ];
            setDoctors(fallbackDoc);
            setFormData((prev) => ({ ...prev, doctorId: String(fallbackDoc[0].id) }));
          }
        }
      } catch (err) {
        console.error("Lỗi khi tải Bác sĩ theo Khoa:", err);
        if (isMounted) {
          const fallbackDoc = [
            {
              id: formData.departmentId,
              full_name: `BS. CK1 Nguyễn Văn Chuyên (Khoa #${formData.departmentId})`,
              specialization: "Bác sĩ điều trị",
            },
          ];
          setDoctors(fallbackDoc);
          setFormData((prev) => ({ ...prev, doctorId: String(fallbackDoc[0].id) }));
        }
      } finally {
        if (isMounted) setLoadingDoctors(false);
      }
    };

    loadDoctorsForDept();
    return () => {
      isMounted = false;
    };
  }, [formData.departmentId]);

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Fill test sample matching prompt
  const handleFillSample = () => {
    const info = getLoggedInUserInfo();
    setFormData((prev) => ({
      ...prev,
      fullName: info.fullName,
      email: info.email,
      phone: info.phone,
      appointmentDate: "2026-08-01",
      appointmentTime: "08:30",
      reason: "Đau đầu, chóng mặt 3 ngày nay",
    }));
  };

  // Format payload exactly as user API spec
  const getFormattedPayload = () => {
    // Make sure time includes :00 seconds
    const timeFormatted =
      formData.appointmentTime && formData.appointmentTime.length === 5
        ? `${formData.appointmentTime}:00`
        : formData.appointmentTime || "08:30:00";

    return {
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      doctorId: Number(formData.doctorId) || 1,
      appointmentDate: formData.appointmentDate,
      appointmentTime: timeFormatted,
      reason: formData.reason.trim(),
    };
  };

  // Helper to remove accents for banking transfer details
  const removeVietnameseTones = (str) => {
    if (!str) return "";
    let cleanStr = str;
    cleanStr = cleanStr.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
    cleanStr = cleanStr.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
    cleanStr = cleanStr.replace(/ì|í|ị|ỉ|ĩ/g, "i");
    cleanStr = cleanStr.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
    cleanStr = cleanStr.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
    cleanStr = cleanStr.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
    cleanStr = cleanStr.replace(/đ/g, "d");
    cleanStr = cleanStr.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
    cleanStr = cleanStr.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
    cleanStr = cleanStr.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
    cleanStr = cleanStr.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
    cleanStr = cleanStr.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
    cleanStr = cleanStr.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
    cleanStr = cleanStr.replace(/Đ/g, "D");
    return cleanStr;
  };

  // Polling effect for payment checking
  useEffect(() => {
    let intervalId = null;
    if (showPaymentModal && paymentStatus === "PENDING" && paymentData?.invoiceCode) {
      intervalId = setInterval(async () => {
        try {
          const res = await getInvoiceStatus(paymentData.invoiceCode);
          if (res?.status === "PAID") {
            setPaymentStatus("PAID");
            clearInterval(intervalId);
            // Re-fetch appointments list to show the confirmed status
            await fetchAppointmentsList();
            
            // Auto close payment modal after 3 seconds
            setTimeout(() => {
              setShowPaymentModal(false);
            }, 3000);
          }
        } catch (e) {
          console.error("Lỗi khi polling trạng thái hóa đơn:", e);
        }
      }, 3000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [showPaymentModal, paymentStatus, paymentData]);

  // Handle submit form
  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!formData.departmentId) {
      setErrorMsg("⚠️ Vui lòng chọn Chuyên khoa khám trước khi đặt lịch!");
      return;
    }
    if (!formData.doctorId) {
      setErrorMsg("⚠️ Vui lòng chọn Bác sĩ phụ trách thuộc chuyên khoa!");
      return;
    }

    const payload = getFormattedPayload();
    setSubmitting(true);

    try {
      const res = await createBooking(payload);

      try {
        const docObj = doctors.find((d) => String(d.id) === String(payload.doctorId));
        const docName = docObj?.full_name || "Bác sĩ phụ trách";
        const deptObj = departments.find((d) => String(d.id) === String(formData.departmentId));
        const deptName = deptObj?.name || "Chuyên khoa";

        // 1. Thông báo cho Bệnh nhân
        addLocalNotification({
          title: "🎉 Đặt lịch khám VIP thành công!",
          message: `Lịch hẹn với ${docName} (${deptName}) lúc ${payload.appointmentTime} ngày ${payload.appointmentDate} đã được ghi nhận.`,
          role: "patient",
          type: "BOOKING_SUCCESS",
          email: payload.email,
          phone: payload.phone,
        });

        // 2. Thông báo cho Bác sĩ
        addLocalNotification({
          title: "🏥 Có bệnh nhân mới vào hàng đợi!",
          message: `BN. ${payload.fullName} vừa đăng ký lịch khám VIP lúc ${payload.appointmentTime} ngày ${payload.appointmentDate}. Lý do: ${payload.reason || "Khám bệnh theo yêu cầu"}.`,
          role: "doctor",
          targetId: String(payload.doctorId),
          type: "NEW_QUEUE_PATIENT",
        });
      } catch (e) {
        // Ignore
      }
      
      // Nếu API trả về invoiceCode để thanh toán QR
      if (res?.success && res?.data?.invoiceCode) {
        // Đóng modal đăng ký lịch hẹn
        setIsModalOpen(false);
        
        // Mở modal thanh toán QR
        setPaymentData({
          invoiceCode: res.data.invoiceCode,
          amount: res.data.amount || 150000,
          patientName: res.data.patientName || payload.fullName,
          doctorName: res.data.doctorName || 'N/A',
          departmentName: res.data.departmentName || 'N/A',
          date: res.data.date || payload.appointmentDate,
          time: res.data.time || payload.appointmentTime,
        });
        setPaymentStatus("PENDING");
        setShowPaymentModal(true);
      } else {
        setSuccessMsg(
          res?.message || "Đặt lịch khám bệnh VIP thành công! Hệ thống đã ghi nhận."
        );
        // Re-fetch appointments list to show the new appointment
        await fetchAppointmentsList();
        // Auto close modal after short delay
        setTimeout(() => {
          setIsModalOpen(false);
          setSuccessMsg("");
        }, 2000);
      }
    } catch (err) {
      console.error("Lỗi đặt lịch khám:", err);
      // Display friendly error message from API if present
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Lỗi không xác định từ máy chủ, vui lòng thử lại!";
      setErrorMsg(
        typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg)
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to render status badge
  const renderStatusBadge = (status) => {
    const s = (status || "PENDING").toUpperCase();
    if (s === "CONFIRMED") {
      return <span className="status-pill confirmed">● Đã xác nhận</span>;
    }
    if (s === "COMPLETED") {
      return <span className="status-pill completed">● Hoàn thành</span>;
    }
    if (s === "CANCELLED" || s === "REJECTED") {
      return <span className="status-pill cancelled">● Đã hủy</span>;
    }
    return <span className="status-pill pending">● Chờ xác nhận</span>;
  };

  return (
    <div className="patient-booking-wrapper">
      {/* 1. HERO BANNER WITH QUICK BOOKING BUTTON */}
      <div className="patient-booking-hero">
        <div className="booking-hero-title-group">
          <h2>
            <CalendarIcon />
            Lịch khám & Đặt chỗ Khám bệnh VIP
          </h2>
          <p>
            Quản lý lịch hẹn y tế và đặt lịch khám bệnh trực tuyến theo đúng Chuyên khoa &
            Bác sĩ từ Cơ sở dữ liệu
          </p>
        </div>
        <div className="booking-hero-actions">
          <button
            type="button"
            className="btn-open-booking-modal"
            onClick={() => {
              const info = getLoggedInUserInfo();
              setFormData((prev) => ({
                ...prev,
                fullName: info.fullName || prev.fullName,
                email: info.email || prev.email,
                phone: info.phone || prev.phone,
              }));
              setIsModalOpen(true);
              setErrorMsg("");
              setSuccessMsg("");
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}><PlusIcon size={16} /> ĐẶT LỊCH KHÁM MỚI</span>
          </button>
          <button
            type="button"
            className="btn-refresh-list"
            onClick={fetchAppointmentsList}
            title="Làm mới danh sách"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
          </button>
        </div>
      </div>

      {/* 2. THANH CÔNG CỤ LỌC & TÌM KIẾM VIP */}
      <div className="appointments-toolbar-card">
        <div className="filter-tabs-group">
          {[
            { key: "ALL", label: "Tất cả" },
            { key: "PENDING", label: "Chờ xác nhận" },
            { key: "CONFIRMED", label: "Đã xác nhận" },
            { key: "COMPLETED", label: "Hoàn thành" },
            { key: "CANCELLED", label: "Đã hủy" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`filter-tab-btn ${statusFilter === tab.key ? "active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="tab-count-badge">{countByStatus(tab.key)}</span>
            </button>
          ))}
        </div>

        <div className="toolbar-right-actions">
          <div className="toolbar-search-box">
            <span className="search-icon" style={{ display: "flex", alignItems: "center" }}><SearchIcon size={18} /></span>
            <input
              type="text"
              placeholder="Tìm theo bác sĩ, chuyên khoa, lý do..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn-clear-search"
                onClick={() => setSearchQuery("")}
              >
                ✕
              </button>
            )}
          </div>

          <div className="view-mode-switch">
            <button
              type="button"
              className={`view-switch-btn ${viewMode === "cards" ? "active" : ""}`}
              onClick={() => setViewMode("cards")}
              title="Lưới Thẻ VIP"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg> Thẻ VIP
            </button>
            <button
              type="button"
              className={`view-switch-btn ${viewMode === "table" ? "active" : ""}`}
              onClick={() => setViewMode("table")}
              title="Bảng chi tiết"
              style={{ display: "inline-flex", alignItems: "center" }}
            >
              <RecordsIcon size={16} style={{ marginRight: 6 }} /> Bảng
            </button>
          </div>
        </div>
      </div>

      {/* 3. DANH SÁCH CUỘC HẸN KHÁM BỆNH VIP */}
      <div className="appointments-list-card">
        <div className="appointments-card-header">
          <div className="appointments-card-title">
            <span>Danh sách Cuộc hẹn Khám bệnh của bạn</span>
            <span className="appointments-badge">
              {filteredAppointments.length} / {appointments.length} Lịch hẹn
            </span>
          </div>
        </div>

        {loadingList ? (
          <div className="appointments-empty">
            <div className="empty-icon-box spin-icon" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
            </div>
            <h3>Đang kết nối API /appointment/patient/:patientId...</h3>
            <p>Hệ thống đang đồng bộ dữ liệu lịch sử đặt chỗ từ máy chủ AuraHealth</p>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="appointments-empty">
            <div className="empty-icon-box" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}><CalendarIcon size={32} /></div>
            <h3>
              {searchQuery || statusFilter !== "ALL"
                ? "Không tìm thấy lịch hẹn phù hợp với bộ lọc"
                : "Bạn chưa có lịch hẹn khám bệnh nào"}
            </h3>
            <p>
              {searchQuery || statusFilter !== "ALL" ? (
                "Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn bộ lọc trạng thái 'Tất cả'."
              ) : (
                <>
                  Hãy nhấn nút <strong>"+ ĐẶT LỊCH KHÁM MỚI"</strong> để kết nối trực tuyến
                  với các Bác sĩ chuyên khoa hàng đầu tại Bệnh viện AuraHealth.
                </>
              )}
            </p>
            {(!searchQuery && statusFilter === "ALL") && (
              <button
                type="button"
                className="btn-open-booking-modal"
                style={{ marginTop: 16 }}
                onClick={() => {
                  const info = getLoggedInUserInfo();
                  setFormData((prev) => ({
                    ...prev,
                    fullName: info.fullName || prev.fullName,
                    email: info.email || prev.email,
                    phone: info.phone || prev.phone,
                  }));
                  setIsModalOpen(true);
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
              >
                <span>+ ĐẶT LỊCH KHÁM NGAY</span>
              </button>
            )}
          </div>
        ) : viewMode === "cards" ? (
          <div className="vip-appointments-grid">
            {filteredAppointments.map((apt, index) => {
              const idDisplay = apt.id ? `#APT-${apt.id}` : `#APT-${100 + index}`;
              const docName = apt.doctor_name || "BS. Chuyên khoa AuraHealth";
              const depName = apt.department_name || apt.specialization || "Khoa Nội Tổng hợp";
              const patName = apt.patient_name || getLoggedInUserInfo().fullName;
              const dateStr = apt.appointment_date
                ? new Date(apt.appointment_date).toLocaleDateString("vi-VN")
                : "01/08/2026";
              const timeStr = apt.appointment_time
                ? String(apt.appointment_time).substring(11, 16) ||
                  String(apt.appointment_time).substring(0, 5)
                : "08:30";

              return (
                <div
                  key={apt.id || index}
                  className="vip-appointment-card"
                  onClick={() => setSelectedApt(apt)}
                >
                  <div className="vip-card-header">
                    {renderStatusPill(apt.status)}
                    <span className="apt-code-badge">{idDisplay}</span>
                  </div>

                  <div className="vip-card-body">
                    <div className="doctor-meta-row">
                      <div className="doctor-avatar-circle" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <UserPatientIcon size={24} style={{ color: "#10b981" }} />
                      </div>
                      <div className="doctor-info-text">
                        <span className="doc-name">{docName}</span>
                        <span className="doc-dep-badge">{depName}</span>
                      </div>
                    </div>

                    <div className="schedule-tile">
                      <ClockIcon />
                      <div className="schedule-text">
                        <span className="schedule-time">{timeStr}</span>
                        <span className="schedule-date">Ngày {dateStr}</span>
                      </div>
                    </div>

                    <div className="symptom-box">
                      <span className="symptom-label">Lý do khám:</span>
                      <p className="symptom-text" title={apt.reason || "Khám theo yêu cầu"}>
                        {apt.reason || "Khám theo yêu cầu"}
                      </p>
                    </div>
                  </div>

                  <div className="vip-card-footer">
                    <div className="patient-tag" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <UserPatientIcon size={16} />
                      <span>{patName}</span>
                    </div>
                    <button
                      type="button"
                      className="btn-view-slip"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedApt(apt);
                      }}
                      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                    >
                      <EyeIcon size={16} /> Phiếu Khám
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="appointments-table-container">
            <table className="appointments-table">
              <thead>
                <tr>
                  <th>Mã Lịch Hẹn</th>
                  <th>Bác sĩ Phụ trách</th>
                  <th>Chuyên khoa</th>
                  <th>Bệnh nhân</th>
                  <th>Thời gian Đặt</th>
                  <th>Triệu chứng / Lý do</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((apt, index) => {
                  const idDisplay = apt.id ? `#APT-${apt.id}` : `#APT-${100 + index}`;
                  const docName = apt.doctor_name || "BS. Chuyên khoa AuraHealth";
                  const depName = apt.department_name || apt.specialization || "Khoa Nội Tổng hợp";
                  const patName = apt.patient_name || getLoggedInUserInfo().fullName;
                  const dateStr = apt.appointment_date
                    ? new Date(apt.appointment_date).toLocaleDateString("vi-VN")
                    : "01/08/2026";
                  const timeStr = apt.appointment_time
                    ? String(apt.appointment_time).substring(11, 16) ||
                      String(apt.appointment_time).substring(0, 5)
                    : "08:30";

                  return (
                    <tr key={apt.id || index}>
                      <td>
                        <span className="apt-code-badge">{idDisplay}</span>
                      </td>
                      <td>
                        <div className="apt-doctor-box">
                          <span className="apt-doctor-name">{docName}</span>
                        </div>
                      </td>
                      <td>
                        <span className="doc-dep-badge">{depName}</span>
                      </td>
                      <td>
                        <span className="apt-patient-name">{patName}</span>
                      </td>
                      <td>
                        <div className="apt-time-box">
                          <ClockIcon />
                          <span>
                            {timeStr} | {dateStr}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div
                          className="apt-reason-text"
                          title={apt.reason || "Khám theo yêu cầu"}
                        >
                          {apt.reason || "Khám theo yêu cầu"}
                        </div>
                      </td>
                      <td>{renderStatusPill(apt.status)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-view-slip-sm"
                          onClick={() => setSelectedApt(apt)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <EyeIcon size={14} /> Phiếu
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. MODAL ĐẶT LỊCH KHÁM MỚI (INTERACTIVE DRAWER) */}
      {isModalOpen && (
        <div
          className="booking-modal-overlay"
          onClick={(e) => {
            if (e.target.className === "booking-modal-overlay") {
              setIsModalOpen(false);
            }
          }}
        >
          <div className="booking-modal-card">
            {/* Modal Header */}
            <div className="booking-modal-header">
              <div className="booking-modal-title">
                <CalendarIcon />
                <span>Tạo Lịch Khám Mới </span>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setIsModalOpen(false)}
                title="Đóng"
              >
                ✕
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmitBooking}>
              <div className="booking-modal-body">
                {/* Alert Banners */}
                {errorMsg && (
                  <div className="booking-alert-banner error">
                    <span>{errorMsg}</span>
                  </div>
                )}
                {successMsg && (
                  <div className="booking-alert-banner success">
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* Section A: Thông tin Bệnh nhân */}
                <h4 className="booking-section-heading">
                  1. Thông tin Bệnh nhân
                </h4>
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Họ và tên bệnh nhân <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      className="form-input-control"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      placeholder="Ví dụ: Nguyễn Văn A"
                      required
                    />
                  </div>
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Email liên hệ <span className="required">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      className="form-input-control"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="nguyenvana@gmail.com"
                      required
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Số điện thoại <span className="required">*</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      className="form-input-control"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="0901234567"
                      required
                    />
                  </div>
                
                </div>

                {/* Section B: Chọn Chuyên khoa & Bác sĩ (DEPENDENT DROPDOWN) */}
                <h4 className="booking-section-heading">
                  2. Chuyên khoa & Bác sĩ (Bắt buộc chọn Khoa trước)
                </h4>
                <div className="form-grid-2">
                  {/* Field 1: Chuyên khoa */}
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Chọn Chuyên khoa <span className="required">* (Bước 1)</span>
                    </label>
                    <select
                      name="departmentId"
                      className="form-input-control"
                      value={formData.departmentId}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">
                        -- Hãy chọn Chuyên khoa để tải Bác sĩ --
                      </option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field 2: Bác sĩ trong khoa */}
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Chọn Bác sĩ trong khoa <span className="required">* (Bước 2)</span>
                    </label>
                    <select
                      name="doctorId"
                      className="form-input-control"
                      value={formData.doctorId}
                      onChange={handleInputChange}
                      disabled={!formData.departmentId || loadingDoctors}
                      required
                    >
                      <option value="">
                        {loadingDoctors
                          ? "🔄 Đang tải Bác sĩ từ Database..."
                          : !formData.departmentId
                          ? "-- Vui lòng chọn Chuyên khoa trước --"
                          : "-- Chọn Bác sĩ phụ trách --"}
                      </option>
                      {doctors.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.full_name || `BS. #${doc.id}`}
                          {doc.specialization ? ` (${doc.specialization})` : ""}
                        </option>
                      ))}
                    </select>
                    {!formData.departmentId ? (
                      <div className="department-doctor-notice warning">
                        Khóa: Bạn phải chọn Chuyên khoa trước để chọn Bác sĩ
                      </div>
                    ) : loadingDoctors ? (
                      <div className="department-doctor-notice info">
                        Đang truy vấn cơ sở dữ liệu Bác sĩ trong khoa...
                      </div>
                    ) : doctors.length > 0 ? (
                      <div className="department-doctor-notice success">
                        Đã tìm thấy {doctors.length} Bác sĩ thuộc Chuyên khoa này
                      </div>
                    ) : (
                      <div className="department-doctor-notice warning">
                        Chưa có bác sĩ nào trong chuyên khoa này
                      </div>
                    )}
                  </div>
                </div>

                {/* Section C: Thời gian & Triệu chứng */}
                <h4 className="booking-section-heading">
                  3. Thời gian Hẹn & Triệu chứng Bệnh
                </h4>
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Ngày hẹn khám <span className="required">*</span>
                    </label>
                    <input
                      type="date"
                      name="appointmentDate"
                      className="form-input-control"
                      value={formData.appointmentDate}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-field-group">
                    <label className="form-field-label">
                      Giờ hẹn khám <span className="required">*</span>
                    </label>
                    <input
                      type="time"
                      name="appointmentTime"
                      className="form-input-control"
                      value={formData.appointmentTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">
                    Triệu chứng / Lý do đến khám <span className="required">*</span>
                  </label>
                  <textarea
                    name="reason"
                    rows={3}
                    className="form-input-control"
                    value={formData.reason}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Đau đầu, chóng mặt 3 ngày nay..."
                    required
                  />
                </div>

                {/* JSON PREVIEW INSPECTOR (SO USER SEES EXACT PAYLOAD) */}
                <div className="booking-json-preview">
                  <div className="json-preview-title">
                    <span>📡 JSON PAYLOAD GỬI ĐẾN API POST /appointment/booking:</span>
                    <span
                      style={{ cursor: "pointer", textDecoration: "underline" }}
                      onClick={() => setShowJsonPreview(!showJsonPreview)}
                    >
                      {showJsonPreview ? "Ẩn JSON" : "Xem JSON"}
                    </span>
                  </div>
                  {showJsonPreview && (
                    <pre style={{ margin: 0 }}>
                      {JSON.stringify(getFormattedPayload(), null, 2)}
                    </pre>
                  )}
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="booking-modal-footer">
                <button
                  type="button"
                  className="btn-cancel-modal"
                  onClick={() => setIsModalOpen(false)}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="btn-submit-booking"
                  disabled={submitting || !formData.departmentId || !formData.doctorId}
                >
                  {submitting ? (
                    <>
                      <span className="spin-icon">🔄</span>
                      <span>Đang tạo Lịch hẹn từ Database...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircleIcon />
                      <span>XÁC NHẬN ĐẶT LỊCH KHÁM</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODAL PHIẾU KHÁM BỆNH ĐIỆN TỬ VIP (ELECTRONIC MEDICAL SLIP) */}
      {selectedApt && (
        <div
          className="booking-modal-overlay"
          onClick={(e) => {
            if (e.target.className === "booking-modal-overlay") {
              setSelectedApt(null);
            }
          }}
        >
          <div className="vip-medical-slip-modal">
            <div className="slip-header">
              <div className="slip-hospital-brand">
                <div className="hospital-logo-badge" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <LogoCrossIcon size={32} />
                </div>
                <div>
                  <h4>BỆNH VIỆN ĐA KHOA QUỐC TẾ AURAHEALTH</h4>
                  <p>Hệ thống Đặt Lịch Khám Điện Tử VIP - Mã Phiếu: #APT-{selectedApt.id || "001"}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-close-slip"
                onClick={() => setSelectedApt(null)}
              >
                ✕
              </button>
            </div>

            <div className="slip-body">
              <div className="barcode-box">
                <div className="barcode-mockup">
                  ||| ||||| || ||| |||| || |||||| | |||| ||
                </div>
                <span>QUÉT MÃ TRÊN ĐỂ TIẾP ĐÓN TẠI KIOSK TỰ ĐỘNG</span>
              </div>

              <div className="slip-grid">
                <div className="slip-row">
                  <span className="slip-label">Bệnh nhân:</span>
                  <span className="slip-value strong">
                    {selectedApt.patient_name || getLoggedInUserInfo().fullName}
                  </span>
                </div>
                <div className="slip-row">
                  <span className="slip-label">Mã bệnh nhân:</span>
                  <span className="slip-value">
                    {selectedApt.patient_code || "BN-AURA-VIP"}
                  </span>
                </div>
                <div className="slip-row">
                  <span className="slip-label">Bác sĩ phụ trách:</span>
                  <span className="slip-value strong">
                    {selectedApt.doctor_name || "BS. Chuyên khoa AuraHealth"}
                  </span>
                </div>
                <div className="slip-row">
                  <span className="slip-label">Chuyên khoa:</span>
                  <span className="slip-value">
                    {selectedApt.department_name ||
                      selectedApt.specialization ||
                      "Khoa Nội Tổng hợp"}
                  </span>
                </div>
                <div className="slip-row">
                  <span className="slip-label">Ngày khám:</span>
                  <span className="slip-value highlight">
                    {selectedApt.appointment_date
                      ? new Date(selectedApt.appointment_date).toLocaleDateString("vi-VN")
                      : "01/08/2026"}
                  </span>
                </div>
                <div className="slip-row">
                  <span className="slip-label">Giờ dự kiến:</span>
                  <span className="slip-value highlight">
                    {selectedApt.appointment_time
                      ? String(selectedApt.appointment_time).substring(11, 16) ||
                        String(selectedApt.appointment_time).substring(0, 5)
                      : "08:30"}
                  </span>
                </div>
                <div className="slip-row full-width">
                  <span className="slip-label">Triệu chứng / Lý do:</span>
                  <p className="slip-reason-text">
                    {selectedApt.reason || "Khám tổng quát định kỳ"}
                  </p>
                </div>
                <div className="slip-row full-width">
                  <span className="slip-label">Trạng thái xác nhận:</span>
                  <div className="slip-status-box">
                    {renderStatusPill(selectedApt.status)}
                  </div>
                </div>
              </div>

              <div className="slip-footer-note">
                <strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <ShieldCheckIcon size={16} /> Lưu ý dành cho bệnh nhân:
                </strong>
                <p>
                  Vui lòng đến trước 15 phút tại sảnh Chăm sóc Khách hàng VIP Bệnh viện AuraHealth,
                  xuất trình phiếu khám điện tử này hoặc CCCD để được ưu tiên vào phòng khám.
                </p>
              </div>
            </div>

            <div className="slip-actions">
              <button
                type="button"
                className="btn-print-slip"
                onClick={() => window.print()}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <DownloadIcon size={16} /> In Phiếu / Tải PDF
              </button>
              <button
                type="button"
                className="btn-close-slip-main"
                onClick={() => setSelectedApt(null)}
              >
                Đóng Phiếu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MODAL THANH TOÁN QR CODE SEPAY */}
      {showPaymentModal && paymentData &&
        createPortal(
          <div
            className="payment-modal-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPaymentModal(false);
              }
            }}
          >
            <div className="payment-modal-card">
            <div className="payment-modal-header">
              <div className="payment-modal-logo">
                <LogoCrossIcon size={32} />
                <span>Thanh Toán Phí Khám VIP</span>
              </div>
              <button 
                type="button" 
                className="payment-modal-close" 
                onClick={() => setShowPaymentModal(false)}
              >
                &times;
              </button>
            </div>
            
            <div className="payment-modal-body">
              {paymentStatus === 'PENDING' ? (
                <>
                  <div className="payment-instructions">
                    <p className="instruction-lead">Vui lòng quét mã QR dưới đây hoặc chuyển khoản thủ công để hoàn tất thủ tục đặt lịch khám.</p>
                    <div className="payment-details-box">
                      <div className="details-row">
                        <span className="details-label">Số tài khoản:</span>
                        <strong className="details-val">{sepayConfig.account}</strong>
                      </div>
                      <div className="details-row">
                        <span className="details-label">Ngân hàng:</span>
                        <strong className="details-val">{sepayConfig.bank === 'MB' ? 'MBBank (Ngân hàng Quân Đội)' : sepayConfig.bank}</strong>
                      </div>
                      <div className="details-row">
                        <span className="details-label">Chủ tài khoản:</span>
                        <strong className="details-val">{sepayConfig.accountName}</strong>
                      </div>
                      <div className="details-row">
                        <span className="details-label">Số tiền:</span>
                        <strong className="details-val amount-highlight">
                          {Number(paymentData.amount).toLocaleString('vi-VN')} VND
                        </strong>
                      </div>
                      <div className="details-row payment-transfer-note">
                        <span className="details-label">Nội dung chuyển khoản (bắt buộc ghi đúng):</span>
                        <strong className="details-val syntax-highlight payment-transfer-code">
                          {`${paymentData.invoiceCode} ${removeVietnameseTones(paymentData.patientName)} dang ky lich kham ${removeVietnameseTones(paymentData.doctorName)} ${removeVietnameseTones(paymentData.departmentName)} ${paymentData.date} ${paymentData.time}`.toUpperCase()}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="payment-qr-container">
                    <div className="qr-frame">
                      <div className="qr-scanner-line"></div>
                      <img 
                        src={`https://img.vietqr.io/image/${sepayConfig.bank}-${sepayConfig.account}-compact2.png?amount=${paymentData.amount}&addInfo=${encodeURIComponent(
                          removeVietnameseTones(
                            `${paymentData.invoiceCode} ${paymentData.patientName} dang ky lich kham ${paymentData.doctorName} ${paymentData.departmentName} ${paymentData.date} ${paymentData.time}`
                          ).toUpperCase()
                        )}&accountName=${encodeURIComponent(sepayConfig.accountName)}`} 
                        alt="QR Code thanh toan VietQR"
                        className="qr-image"
                      />
                    </div>
                    <div className="payment-status-checking">
                      <span className="spinner"></span>
                      <span>Hệ thống đang tự động kiểm tra giao dịch chuyển khoản...</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="payment-success-screen">
                  <div className="success-icon-wrap">
                    <CheckCircleIcon size={80} style={{ color: "#10B981" }} />
                  </div>
                  <h3>Thanh toán thành công!</h3>
                  <p>Lịch khám của bạn đã được chuyển sang trạng thái <strong>Đã xác nhận</strong>.</p>
                  <p className="countdown-text">Hộp thoại sẽ tự động đóng sau giây lát...</p>
                </div>
              )}
            </div>

            <div className="payment-modal-footer">
              <button 
                type="button" 
                className="btn-payment-close" 
                onClick={() => setShowPaymentModal(false)}
              >
                Đóng / Thanh toán sau
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* SEPAY VIP PAYMENT SUCCESS NOTIFICATION MODAL */}
      {showPaymentSuccessModal && paymentData && createPortal(
        <div className="payment-modal-overlay">
          <div className="payment-success-modal-card animate-popup">
            <div className="success-modal-top-decor"></div>
            <div className="success-modal-body">
              <div className="success-badge-icon-wrap">
                <CheckCircleIcon size={76} style={{ color: "#10B981" }} />
              </div>
              <h3 className="success-modal-title">THANH TOÁN THÀNH CÔNG!</h3>
              <p className="success-modal-subtitle">
                Giao dịch chuyển khoản qua ngân hàng <strong>{sepayConfig.bank}</strong> đã được hệ thống <strong>SePay Webhook</strong> xác nhận tự động.
              </p>

              <div className="success-receipt-box">
                <div className="receipt-row">
                  <span className="receipt-label">Mã hóa đơn:</span>
                  <strong className="receipt-val code-badge">{paymentData.invoiceCode}</strong>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Bệnh nhân:</span>
                  <strong className="receipt-val">{paymentData.patientName}</strong>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Bác sĩ / Khoa:</span>
                  <strong className="receipt-val">{paymentData.doctorName} - {paymentData.departmentName}</strong>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Thời gian hẹn:</span>
                  <strong className="receipt-val">{paymentData.time} | {paymentData.date}</strong>
                </div>
                <div className="receipt-row receipt-total-row">
                  <span className="receipt-label">Số tiền đã chuyển:</span>
                  <strong className="receipt-val total-highlight">
                    {Number(paymentData.amount).toLocaleString("vi-VN")} VNĐ
                  </strong>
                </div>
                <div className="receipt-row">
                  <span className="receipt-label">Trạng thái:</span>
                  <span className="status-pill confirmed">● ĐÃ XÁC NHẬN (PAID)</span>
                </div>
              </div>

              <div className="success-modal-note">
                💡 Lịch hẹn của quý khách đã được lưu vào hệ thống bệnh viện VIP với trạng thái <strong>Đã xác nhận</strong>.
              </div>

              <div className="success-modal-footer">
                <button
                  type="button"
                  className="btn-success-done"
                  onClick={() => {
                    setShowPaymentSuccessModal(false);
                    fetchAppointmentsList();
                  }}
                >
                  Hoàn tất & Xem lịch khám
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

