$(document).ready(function() {
    const apiUrl = 'https://qw1kss4c4b.execute-api.us-east-1.amazonaws.com/prod/bukutamu';
    let selectedGuestId = null;

    // Fungsi untuk menampilkan notifikasi
    function showNotification(message, type) {
        const notification = $('#notification');
        notification.removeClass('hidden bg-green-500 bg-red-500 bg-pink-500');
        notification.addClass(type === 'success' ? 'bg-pink-500' : 'bg-red-500');
        notification.text(message);
        notification.removeClass('hidden');

        setTimeout(() => {
            notification.addClass('hidden');
        }, 3000);
    }

    // Fetch guests (READ - GET)
    function loadGuests() {
        $.ajax({
            url: apiUrl,
            method: 'GET',
            success: function(response) {
                console.log('Respons API:', response);

                // Cek apakah response masih berupa string/punya .body atau sudah berupa Array
                let data = response;
                if (typeof response === 'string') {
                    data = JSON.parse(response);
                } else if (response && typeof response.body === 'string') {
                    data = JSON.parse(response.body);
                }

                // Urutkan data dari yang terbaru
                const sortedData = Array.isArray(data) 
                    ? data.sort((a, b) => Number(b.id) - Number(a.id)) 
                    : [];

                $('#guestList').empty();

                if (sortedData.length === 0) {
                    showNotification('Daftar tamu kosong.', 'warning');
                } else {
                    showNotification('Daftar tamu berhasil dimuat.', 'success');
                }

                sortedData.forEach((guest, index) => {
                    $('#guestList').append(`
                        <tr>
                            <td class="p-2">${index + 1}</td>
                            <td class="p-2">${guest.nama}</td>
                            <td class="p-2">${guest.pesan}</td>
                            <td class="p-2">
                                <button class="bg-pink-300 text-white px-2 py-1 rounded-md hover:bg-pink-400 transition-transform transform hover:scale-105 font-secondary" onclick="editGuest('${guest.id}', '${guest.nama}', '${guest.pesan}')">Edit</button>
                                <button class="bg-red-300 text-white px-2 py-1 rounded-md hover:bg-red-400 transition-transform transform hover:scale-105 font-secondary" onclick="deleteGuest('${guest.id}')">Hapus</button>
                            </td>
                        </tr>
                    `);
                });
            },
            error: function(xhr, status, error) {
                console.error('Error GET:', xhr.status, xhr.responseText || error);
                showNotification('Gagal memuat daftar tamu!', 'danger');
            }
        });
    }

    // Tambah/Edit tamu (CREATE/UPDATE - POST/PUT)
    $('#guestForm').submit(function(event) {
        event.preventDefault();
        const name = $('#name').val();
        const message = $('#message').val();
        const method = selectedGuestId ? 'PUT' : 'POST';
        const url = selectedGuestId ? `${apiUrl}/${selectedGuestId}` : apiUrl;

        $.ajax({
            url: url,
            method: method,
            data: JSON.stringify({ nama: name, pesan: message }),
            contentType: 'application/json',
            success: function() {
                $('#name').val('');
                $('#message').val('');
                selectedGuestId = null;

                // Beri jeda 1 detik untuk POST karena data melewati antrean SQS dulu sebelum masuk DynamoDB
                setTimeout(() => {
                    loadGuests();
                }, method === 'POST' ? 1000 : 0);

                if (method === 'POST') {
                    showNotification('Tamu berhasil ditambahkan!', 'success');
                } else {
                    showNotification('Tamu berhasil diperbarui!', 'success');
                }
            },
            error: function(xhr, status, error) {
                console.error(`Error ${method}:`, xhr.status, xhr.responseText || error);
                if (method === 'POST') {
                    showNotification('Gagal menambahkan tamu!', 'danger');
                } else {
                    showNotification('Gagal memperbarui tamu!', 'danger');
                }
            }
        });
    });

    // Edit guest
    window.editGuest = function(id, name, message) {
        selectedGuestId = id;
        $('#name').val(name);
        $('#message').val(message);
        showNotification('Edit mode: Silakan perbarui data tamu.', 'info');
    };

    // Hapus tamu (DELETE)
    window.deleteGuest = function(id) {
        $.ajax({
            url: `${apiUrl}/${id}`,
            method: 'DELETE',
            success: function() {
                loadGuests();
                showNotification('Tamu berhasil dihapus!', 'success');
            },
            error: function(xhr, status, error) {
                console.error('Error DELETE:', xhr.status, xhr.responseText || error);
                showNotification('Gagal menghapus tamu!', 'danger');
            }
        });
    };

    // Load daftar tamu saat halaman dimuat
    loadGuests();
});