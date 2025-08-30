import React, { useState, useEffect, useRef } from 'react';
import { Image } from 'react-bootstrap';
import { supabase } from './createClient';
import Swal from 'sweetalert2';
import './App.css';
import { jsPDF } from "jspdf";
// import UserCard from './components/updatepop/UserCard';

const App = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [filteredPeople, setFilteredPeople] = useState([]);
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('asc');

  const [user, setUser] = useState({ name: '', age: '', imageFile: null, resumeFile: null });
  const [editMode, setEditMode] = useState(false);
  const [editUserId, setEditUserId] = useState(null);
  const [nameError, setNameError] = useState('');

  const imageInputRef = useRef(null);
  const resumeInputRef = useRef(null);

  const [previewImage, setPreviewImage] = useState(null);
  const [previewResume, setPreviewResume] = useState(null);

  const [selectedUserIds, setSelectedUserIds] = useState([]);



  useEffect(() => {
    fetchUsers();
  }, [sortBy, sortOrder]);

  async function fetchUsers() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order(sortBy, { ascending: sortOrder === 'asc' });

    if (error) {
      console.error('Fetch error:', error);
    } else {
      setUsers(data);
      setFilteredPeople(data);
    }
  }

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const getArrow = (column) => {
    if (sortBy === column) {
      return sortOrder === 'asc' ? '⬆️' : '⬇️';
    }
    return '';
  };

  function handleChange(event) {
    const { name, value, files } = event.target;


    if (name === 'imageFile') {
      const file = files[0];
      setUser((prev) => ({ ...prev, imageFile: file }));

      if (file) {
        const previewUrl = URL.createObjectURL(file);
        setPreviewImage(previewUrl);
      } else {
        setPreviewImage(null);
      }
      return;
    }

    if (name === 'resumeFile') {
      const file = files && files[0];

      setUser((prev) => ({ ...prev, resumeFile: file }));

      if (file) {
        const previewResumeUrl = URL.createObjectURL(file);
        setPreviewResume(previewResumeUrl);
      } else {
        setPreviewResume(null);
      }

      return;
    }

    if (name === 'name') {
      const isValid = /^[a-zA-Z.\s]*$/.test(value);
      if (!isValid) {
        setNameError('Only alphabets, space, and period (.) are allowed');
        return;
      } else {
        setNameError('');
      }
    }

    setUser((prev) => ({ ...prev, [name]: value }));
  }

  async function createUser(e) {
    e.preventDefault();

    let avatar_url = '';
    let resume_url = '';

    if (user.imageFile) {
      avatar_url = await uploadImage(user.imageFile);
    }

    if (user.resumeFile) {
      resume_url = await uploadResume(user.resumeFile);
    }

    const { error } = await supabase.from('users').insert({
      name: user.name,
      age: parseInt(user.age),
      avatar_url,
      resume_url
    });

    if (error) {
      Swal.fire("Error", "Something went wrong!", "error");
      console.error('Create error:', error);
    } else {
      Swal.fire({ title: "Success!", text: "Your User Added Successfully.", icon: "success" });
      setUser({ name: '', age: '', imageFile: null, resumeFile: null });
      if (imageInputRef.current) imageInputRef.current.value = '';
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      setEditUserId(null);
      setPreviewImage(null);
      setPreviewResume(null);
      document.querySelector('input[name="imageFile"]').value = '';
      document.querySelector('input[name="resumeFile"]').value = '';
      fetchUsers();
    }
  }

  const uploadImage = async (file) => {

    if (!file) throw new Error("No image file selected.");

    const fileExt = file.name?.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

    const { error } = await supabase.storage
      .from('user-images')
      .upload(filePath, file);

    if (error) throw error;

    const { data, error: urlError } = supabase.storage
      .from('user-images')
      .getPublicUrl(filePath);

    if (urlError) throw urlError;

    return data.publicUrl;
  };

  const uploadResume = async (file) => {
    if (!file) throw new Error("No resume file selected.");

    const fileExt = file.name?.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `resumes/${fileName}`;

    const { error } = await supabase.storage
      .from('user-images')
      .upload(filePath, file);

    if (error) throw error;

    const { data, error: urlError } = supabase.storage
      .from('user-images')
      .getPublicUrl(filePath);

    if (urlError) throw urlError;

    return data.publicUrl;
  };

  async function deleteUser(userId, avatar_url, resume_url) {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!"
    });

    if (result.isConfirmed) {
      if (avatar_url) {
        const path = avatar_url.split('/user-images/')[1];
        await supabase.storage.from('user-images').remove([`avatars/${path}`]);
      }
      if (resume_url) {
        const path = resume_url.split('/user-images/')[1];
        await supabase.storage.from('user-images').remove([`resumes/${path}`]);
      }

      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (error) {
        console.error('Delete error:', error);
        Swal.fire("Error", "Something went wrong!", "error");
      } else {
        Swal.fire("Deleted!", "User has been deleted.", "success");
        fetchUsers();
      }
    }
  }

  function handleEdit(userData) {
    setEditMode(true);
    setEditUserId(userData.id);
    setUser({
      name: userData.name,
      age: userData.age,
      imageFile: null, // no file object available, just the preview
      resumeFile: null,
    });

    setPreviewImage(userData.avatar_url); // show existing image
    setPreviewResume(userData.resume_url); // show existing image
  }

  function cancelEdit() {
    setEditMode(false);
    setEditUserId(null);
    setUser({ name: '', age: '', imageFile: null, resumeFile: null });
    setPreviewImage(null);
    setPreviewResume(null);

    // Optionally reset file input fields
    const imageInput = document.querySelector('input[name="imageFile"]');
    const resumeInput = document.querySelector('input[name="resumeFile"]');
    if (imageInput) imageInput.value = '';
    if (resumeInput) resumeInput.value = '';
  }

  async function updateUser(e) {
    e.preventDefault();

    let avatar_url = null;
    let resume_url = null;

    if (user.imageFile) {
      avatar_url = await uploadImage(user.imageFile);
    }
    if (user.resumeFile) {
      resume_url = await uploadResume(user.resumeFile);
    }


    const { data, error } = await supabase
      .from('users')
      .update({ name: user.name, age: parseInt(user.age), avatar_url, resume_url })
      .eq('id', editUserId);

    if (error) {
      console.error('Update error:', error);
    } else {
      Swal.fire({ title: "Updated!", text: "Your User Updated Successfully.", icon: "success" });
      setEditMode(false);
      setEditUserId(null);
      setPreviewImage(null);

      setUser({ name: '', age: '', imageFile: null, resumeFile: null });

      document.querySelector('input[name="imageFile"]').value = '';
      document.querySelector('input[name="resumeFile"]').value = '';

      fetchUsers();
    }
  }

  function handleSearch(e) {
    const value = e.target.value;
    setSearch(value);
    const filtered = users.filter((user) =>
      user.name.toLowerCase().includes(value.toLowerCase()) ||
      user.id.toString().includes(value.toLowerCase()) ||
      user.age.toString().includes(value.toLowerCase())
    );
    setFilteredPeople(filtered);
  }


  function handleAvatarClick(imageUrl, userName) {
    if (!imageUrl) return;

    Swal.fire({
      title: userName,
      imageUrl: imageUrl,
      imageAlt: 'User Avatar',
      showCloseButton: true,
      showConfirmButton: false,
      width: '500',
      padding: '1em',
      background: '#fff',
    });
  }


  async function handleMultiDelete() {
    const confirm = await Swal.fire({
      title: 'Delete selected users?',
      text: "This action cannot be undone!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete them!',
      cancelButtonText: 'Cancel',
    });

    if (confirm.isConfirmed) {
      for (let userId of selectedUserIds) {
        const user = users.find((u) => u.id === userId);

        // Remove avatar
        if (user.avatar_url) {
          const path = user.avatar_url.split('/user-images/')[1];
          await supabase.storage.from('user-images').remove([`avatars/${path}`]);
        }

        // Remove resume
        if (user.resume_url) {
          const path = user.resume_url.split('/user-images/')[1];
          await supabase.storage.from('user-images').remove([`resumes/${path}`]);
        }

        // Delete from DB
        await supabase.from('users').delete().eq('id', userId);
      }

      setSelectedUserIds([]);
      fetchUsers();
      Swal.fire('Deleted!', 'Selected users have been deleted.', 'success');
    }
  }

  const cancelSelection = () => {
    setSelectedUserIds([]);
  };


  const exportUserToPDF = async (user) => {
    // Confirm before export
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to export this user data to PDF?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, export it!",
    });

    if (!result.isConfirmed) {
      return; // cancel if not confirmed
    }

    // Create PDF
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("User Information", 20, 20);

    doc.setFontSize(12);
    doc.text(`Name: ${user.name || ""}`, 20, 40);
    doc.text(`Age: ${user.age || ""}`, 20, 50);
    doc.text(`Avatar URL: ${user.avatar_url || ""}`, 20, 70);
    doc.text(`Resume URL: ${user.resume_url || ""}`, 20, 80);
// doc.text(`Email: ${user.email || ""}`, 20, 60);
    // Save PDF
    doc.save(`${user.name || "user"}_data.pdf`);
  };


  return (
    <>
      <div>
        <div className='container crud-user'>
          <h5>{editMode ? 'Edit User' : 'Create User'}</h5>
          <br />
          <form onSubmit={editMode ? updateUser : createUser}>
            <div className="row">
              <div className="col-md-4">
                <input
                  type="text"
                  placeholder="Enter Your Fullname"
                  name="name"
                  value={user.name}
                  onChange={handleChange}
                  required
                  className='form-control'
                  style={{ borderColor: nameError ? 'red' : undefined }}
                />{' '}
                {nameError && <div style={{ color: 'red', fontSize: '12px' }}>{nameError}</div>}
                &nbsp;

                <div className="label-div">
                  <label htmlFor="imageFile"><b>Add profile picture:</b></label><br />

                  <input type="file" name="imageFile" id="imageFile" required onChange={handleChange} ref={imageInputRef} />
                  <br />
                  {previewImage && (
                    <img
                      src={previewImage}
                      alt="Preview"
                      style={{ width: '50px', height: '50px', marginTop: '10px', borderRadius: '5px', objectFit: 'cover' }}
                    />
                  )}
                </div>
              </div>
              <div className="col-md-4">
                <select
                  name="age"
                  value={user.age}
                  onChange={handleChange}
                  required
                  className='form-select'
                >
                  <option value="">Select Age</option>
                  {[...Array(73)].map((_, i) => {
                    const age = i + 18;
                    return (
                      <option key={age} value={age}>
                        {age}
                      </option>
                    );
                  })}
                </select>
                &nbsp;

                <div className="label-div">
                  <label htmlFor="resumeFile"><b>Upload Resume:</b></label>
                  <input type="file" name="resumeFile" id="resumeFile" required accept=".pdf,.doc,.docx" onChange={handleChange} ref={resumeInputRef} />
                  <br />
                  {previewResume && (
                    <a href={previewResume} target="_blank" rel="noopener noreferrer">
                      View Resume
                    </a>
                  )}
                </div>
              </div>


              <div className="col-md-4 submit-btns">
                <button type="submit" className='text-decoration-none btn btn-sm btn-success mx-1'>{editMode ? 'Save Changes' : 'Create User'}</button> <br />
                {editMode && (
                  <>
                    <button type="button" className='text-decoration-none btn btn-sm btn-primary mx-1' onClick={cancelEdit}>Cancel</button>
                  </>
                )}
              </div>
            </div>
          </form>
        </div>
        <br />
        <div className='container crud-user'>
          <h5>Search Users</h5>
          <br />
          <input
            type="text"
            placeholder="Search Users Here..."
            value={search}
            onChange={handleSearch}
            className='form-control'
          />
          <br />
          <div className='table-design'>
            {selectedUserIds.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                <button onClick={handleMultiDelete} className='text-decoration-none btn btn-sm btn-danger mx-1' style={{ marginRight: '10px' }}>
                  Delete Selected ({selectedUserIds.length})
                </button>
                <button onClick={cancelSelection} className='text-decoration-none btn btn-sm btn-primary mx-1'>
                  Cancel
                </button>
              </div>
            )}
            <br />
            <table className="table-primary">
              <thead>
                <tr>
                  <th>
                    <input type="checkbox" onChange={(e) => {
                      if (e.target.checked) {
                        const allIds = users.map((u) => u.id);
                        setSelectedUserIds(allIds);
                      } else {
                        setSelectedUserIds([]);
                      }
                    }}
                      checked={selectedUserIds.length === users.length && users.length > 0}
                    />
                  </th>
                  <th onClick={() => handleSort('id')}>ID {getArrow('id')}</th>
                  <th>Avatar</th>
                  <th onClick={() => handleSort('name')}>Name {getArrow('name')}</th>
                  <th onClick={() => handleSort('age')}>Age {getArrow('age')}</th>
                  <th>Resume</th>
                  <th>Export Data</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPeople.length > 0 ? (
                  filteredPeople.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(user.id)}
                          onChange={() => {
                            setSelectedUserIds((prev) =>
                              prev.includes(user.id)
                                ? prev.filter((id) => id !== user.id)
                                : [...prev, user.id]
                            );
                          }}
                        />
                      </td>
                      <td>{user.id}</td>
                      <td className='avatar-image'>
                        {user.avatar_url && (
                          <Image
                            src={user.avatar_url}
                            alt="Avatar"
                            style={{ width: '50px', height: '50px', cursor: 'pointer' }}
                            onClick={() => handleAvatarClick(user.avatar_url, user.name)}
                            title="Click to preview"
                          />
                        )}
                      </td>
                      <td>{user.name}</td>
                      <td>{user.age}</td>
                      <td><a href={user.resume_url} target="_blank" rel="noopener noreferrer">Download</a></td>
                      <td>
                        <button className='text-decoration-none btn btn-sm btn-info mx-1' onClick={() => exportUserToPDF(user)} >
                          Export File
                        </button>
                      </td>
                      <td>
                        <button onClick={() => handleEdit(user)} className='text-decoration-none btn btn-sm btn-primary mx-1'>Edit</button> &nbsp;
                        <button onClick={() => deleteUser(user.id, user.avatar_url, user.resume_url)} className='text-decoration-none btn btn-sm btn-danger mx-1'>Delete</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6">No users found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
};

export default App;
