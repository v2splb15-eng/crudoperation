import React from "react";

function UserCard({ user }) {
  // Function to export one user's data
  const handleExportUser = (userData) => {
    if (!userData) return;

    const fileData = JSON.stringify(userData, null, 2); // Pretty JSON
    const blob = new Blob([fileData], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    // Create a hidden download link
    const link = document.createElement("a");
    link.href = url;
    link.download = `${userData.name || "user"}_data.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        border: "1px solid #ccc",
        margin: "10px",
        padding: "10px",
        borderRadius: "6px",
      }}
    >
      <h4>{user.name}</h4>
      <p>Age: {user.age}</p>
      <p>Email: {user.email}</p>

      {user.avatar_url && (
        <img
          src={user.avatar_url}
          alt="avatars"
          style={{ width: "80px", borderRadius: "50%" }}
        />
      )}

      <br />
      <button onClick={() => handleExportUser(user)}>Export User Data</button>
    </div>
  );
}

export default UserCard;
