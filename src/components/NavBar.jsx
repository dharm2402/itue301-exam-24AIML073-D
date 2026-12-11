import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function NavBar() {
  const { user, role, token, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header className="site-header">
      <Link className="brand" to={token ? (role === "doctor" ? "/doctor" : "/book") : "/"}>
        <span className="brand-mark" aria-hidden="true">M</span>
        <span>MediSlot</span>
      </Link>
      <nav className="nav-links" aria-label="Main navigation">
        {token ? (
          <>
            {role === "patient" && (
              <>
                <NavLink to="/book">Book appointment</NavLink>
                <NavLink to="/my-appointments">My appointments</NavLink>
              </>
            )}
            {role === "doctor" && <NavLink to="/doctor">Doctor panel</NavLink>}
            <span className="nav-user">{user?.name || role}</span>
            <button className="button button-quiet button-small" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/">Log in</NavLink>
            <NavLink to="/signup">Create account</NavLink>
            <NavLink to="/doctor/login">Doctor sign in</NavLink>
            <NavLink to="/doctor/register">Doctor registration</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
