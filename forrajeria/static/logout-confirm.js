document.addEventListener('DOMContentLoaded', function () {
    const logoutLinks = document.querySelectorAll('a.btn-salir, a[href="/logout"]');

    logoutLinks.forEach(function (link) {
        link.addEventListener('click', function (event) {
            event.preventDefault();
            const targetUrl = link.getAttribute('href') || '/logout';

            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: '¿Cerrar sesión?',
                    text: '¿Estás seguro de que querés salir del sistema?',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Aceptar',
                    cancelButtonText: 'Cancelar',
                    confirmButtonColor: '#ef4444',
                    cancelButtonColor: '#64748b',
                    focusCancel: true
                }).then(function (result) {
                    if (result.isConfirmed) {
                        window.location.href = targetUrl;
                    }
                });
            } else if (window.confirm('¿Estás seguro de que querés cerrar sesión?')) {
                window.location.href = targetUrl;
            }
        });
    });
});
