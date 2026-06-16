// src/pages/Login/Login.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { loginApi } from "../../services/authService";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "manager@example.com",
    password: "manager123",
  });

  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password.trim()) {
      setError("Vui lòng nhập email và mật khẩu");
      return;
    }

    try {
      setError("");

      const data = await loginApi({
        email: formData.email.trim(),
        password: formData.password.trim(),
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "ADMIN") {
        navigate("/admin/users");
        return;
      }

      if (data.user.role === "MANAGER") {
        navigate("/dashboard");
        return;
      }

      if (data.user.role === "DRIVER") {
        navigate("/driver/profile");
        return;
      }

      navigate("/login");
    } catch (error) {
      console.error("LOGIN ERROR:", error);

      const message =
        error.response?.data?.message || "Đăng nhập thất bại. Vui lòng thử lại.";

      setError(message);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-icon">
          <LogIn size={42} />
        </div>

        <h1>Đăng nhập</h1>
        <p className="login-subtitle">
          Hệ thống quản lý hồ sơ và pháp lý tài xế
        </p>


        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label>Email</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Nhập email"
            />
          </div>

          <div className="form-group">
            <label>Mật khẩu</label>
            <div className="password-input-wrapper">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={handleChange}
                placeholder="Nhập mật khẩu"
              />
              <button
                type="button"
                className="toggle-password-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && <p className="login-error">{error}</p>}

          <button type="submit" className="login-button">
            Đăng nhập
          </button>
        </form>

      </div>
    </div>
  );
}

export default Login;