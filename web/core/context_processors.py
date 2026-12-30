"""Site-wide template context for author and social links."""


def author_info(request):
    return {
        "AUTHOR": {
            "name": "Gunti Hemanth Kumar",
            "initials": "GH",
            "role": "AI Engineer",
            "phone": "+91 6301716863",
            "email": "hk744610@gmail.com",
            "linkedin": "https://www.linkedin.com/in/hemanth131104",
            "github": "https://github.com/hemanth210205",
            "anemiscan_repo": "https://github.com/hemanth210205/Anemi-Scan",
            "gfg": "",
            "leetcode": "",
            "college": "Indian Institute of Information Technology, Surat",
            "degree": "Computer Science and Engineering",
            "degree_status": "Graduate",
            "location": "Surat, Gujarat, India",
            "years": "",
            "cgpa": "",
        }
    }
